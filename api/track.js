/**
 * Privacy-conscious article view counter for Vercel.
 *
 * Required environment variables (Upstash Redis REST API):
 *   UPSTASH_REDIS_REST_URL (or KV_REST_API_URL)
 *   UPSTASH_REDIS_REST_TOKEN (or KV_REST_API_TOKEN)
 *
 * Optional:
 *   ANALYTICS_HASH_SALT — extra salt for the daily visitor hash.
 *
 * Without Redis configuration this endpoint returns 204 and does nothing,
 * so local development and preview builds keep working without secrets.
 */

const SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{0,120}$/;
const BOT_PATTERN = /bot|crawl|spider|slurp|preview|headless|curl|wget|python-requests|axios/i;

function getRedisConfig() {
	const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
	const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
	if (!url || !token) return null;
	return { url: url.replace(/\/$/, ''), token };
}

async function redisPipeline(config, commands) {
	const response = await fetch(`${config.url}/pipeline`, {
		method: 'POST',
		headers: {
			Authorization: `Bearer ${config.token}`,
			'Content-Type': 'application/json',
		},
		body: JSON.stringify(commands),
	});
	if (!response.ok) {
		throw new Error(`Redis pipeline failed with ${response.status}`);
	}
	return response.json();
}

function readHeader(headers, name) {
	if (!headers) return '';
	if (typeof headers.get === 'function') return headers.get(name) ?? '';
	return headers[name] ?? headers[name.toLowerCase()] ?? '';
}

async function visitorHash(request, date) {
	const forwarded = readHeader(request.headers, 'x-forwarded-for');
	const ip =
		(typeof forwarded === 'string' ? forwarded.split(',')[0]?.trim() : '') ||
		readHeader(request.headers, 'x-real-ip') ||
		'unknown';
	const ua = readHeader(request.headers, 'user-agent') || 'unknown';
	const salt = process.env.ANALYTICS_HASH_SALT ?? 'sourav-dev-blog-views';
	const data = new TextEncoder().encode(`${date}:${ip}:${ua}:${salt}`);
	const digest = await crypto.subtle.digest('SHA-256', data);
	return Array.from(new Uint8Array(digest))
		.slice(0, 16)
		.map((byte) => byte.toString(16).padStart(2, '0'))
		.join('');
}

export default async function handler(request, response) {
	if (request.method !== 'POST') {
		response.setHeader('Allow', 'POST');
		response.status(405).json({ error: 'Method not allowed' });
		return;
	}

	const userAgent = readHeader(request.headers, 'user-agent');
	if (!userAgent || BOT_PATTERN.test(userAgent)) {
		response.status(204).end();
		return;
	}

	let payload;
	try {
		payload = typeof request.body === 'string' ? JSON.parse(request.body) : request.body;
	} catch {
		response.status(400).json({ error: 'Invalid JSON body' });
		return;
	}

	const slug = payload && typeof payload.slug === 'string' ? payload.slug.trim() : '';
	if (!SLUG_PATTERN.test(slug)) {
		response.status(400).json({ error: 'Invalid article slug' });
		return;
	}

	const config = getRedisConfig();
	if (!config) {
		response.status(204).end();
		return;
	}

	const date = new Date().toISOString().slice(0, 10);
	const hash = await visitorHash(request, date);
	const seenKey = `view:seen:${date}:${slug}`;
	const dayKey = `view:day:${date}:${slug}`;
	const totalKey = `view:total:${slug}`;

	try {
		// SADD returns 1 only for a new daily visitor; only then increment counts.
		const [added] = await redisPipeline(config, [['SADD', seenKey, hash]]);
		const isNew = Number(added?.result ?? 0) === 1;

		if (isNew) {
			await redisPipeline(config, [
				['EXPIRE', seenKey, 60 * 60 * 36],
				['INCR', dayKey],
				['INCR', totalKey],
			]);
		}

		response.status(204).end();
	} catch (error) {
		console.error('Article view tracking failed:', error);
		response.status(204).end();
	}
}
