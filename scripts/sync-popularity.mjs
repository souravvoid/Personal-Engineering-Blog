#!/usr/bin/env node
/**
 * Sync recorded article views from Upstash Redis into src/data/popularity.json.
 *
 * Required environment variables:
 *   UPSTASH_REDIS_REST_URL (or KV_REST_API_URL)
 *   UPSTASH_REDIS_REST_TOKEN (or KV_REST_API_TOKEN)
 *
 * The generated popularity file contains only aggregate counts:
 *   weekly  = reads in the last 7 days (including today, UTC)
 *   monthly = reads in the last 30 days (including today, UTC)
 *   allTime = reads recorded for the article
 */

import { writeFile } from 'node:fs/promises';
import path from 'node:path';

const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;

if (!url || !token) {
	console.error('Missing Upstash Redis environment variables. Nothing was changed.');
	process.exit(1);
}

const baseUrl = url.replace(/\/$/, '');

async function command(...args) {
	const response = await fetch(`${baseUrl}/${args.map(encodeURIComponent).join('/')}`, {
		headers: { Authorization: `Bearer ${token}` },
	});
	if (!response.ok) {
		throw new Error(`Redis command ${args[0]} failed with ${response.status}`);
	}
	const data = await response.json();
	return data.result;
}

async function scanKeys(pattern) {
	let cursor = '0';
	const keys = [];
	do {
		const [nextCursor, batch] = await command('SCAN', cursor, 'MATCH', pattern, 'COUNT', '500');
		cursor = String(nextCursor);
		if (Array.isArray(batch)) keys.push(...batch);
	} while (cursor !== '0');
	return keys;
}

function lastNDates(days) {
	const dates = [];
	const now = new Date();
	for (let index = 0; index < days; index += 1) {
		const day = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - index));
		dates.push(day.toISOString().slice(0, 10));
	}
	return dates;
}

function parseDayKey(key) {
	const match = /^view:day:(\d{4}-\d{2}-\d{2}):(.+)$/.exec(key);
	return match ? { date: match[1], slug: match[2] } : null;
}

const weeklyDates = new Set(lastNDates(7));
const monthlyDates = new Set(lastNDates(30));

const [dayKeys, totalKeys] = await Promise.all([
	scanKeys('view:day:*'),
	scanKeys('view:total:*'),
]);

const articles = {};
const ensure = (slug) => {
	articles[slug] ??= { weekly: 0, monthly: 0, allTime: 0 };
	return articles[slug];
};

for (const key of totalKeys) {
	const slug = key.replace(/^view:total:/, '');
	if (!slug) continue;
	const value = Number(await command('GET', key));
	if (Number.isFinite(value) && value > 0) ensure(slug).allTime = value;
}

for (const key of dayKeys) {
	const parsed = parseDayKey(key);
	if (!parsed) continue;
	if (!weeklyDates.has(parsed.date) && !monthlyDates.has(parsed.date)) continue;
	const value = Number(await command('GET', key));
	if (!Number.isFinite(value) || value <= 0) continue;
	const entry = ensure(parsed.slug);
	if (weeklyDates.has(parsed.date)) entry.weekly += value;
	if (monthlyDates.has(parsed.date)) entry.monthly += value;
}

const output = {
	generatedAt: new Date().toISOString(),
	source: 'upstash-redis',
	articles,
};

const outputPath = path.resolve('src/data/popularity.json');
await writeFile(outputPath, `${JSON.stringify(output, null, '\t')}\n`);
console.log(`Wrote ${Object.keys(articles).length} article popularity entries to ${outputPath}`);
