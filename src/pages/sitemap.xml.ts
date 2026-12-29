import type { APIRoute } from 'astro';
import { categories } from '../data/categories';
import { topics } from '../data/topics';
import {
	articlePath,
	getAllArticles,
	getAllTags,
	type Article,
} from '../lib/articles';
import { absoluteUrl } from '../lib/seo';

function escapeXml(value: string): string {
	return value
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&apos;');
}

function articleLastModified(article: Article): string {
	const modified = article.data.updatedAt ?? article.data.publishedAt;
	return modified.toISOString().slice(0, 10);
}

function latestArticleDate(articles: Article[]): string | undefined {
	if (articles.length === 0) return undefined;
	const dates = articles.map((article) => (article.data.updatedAt ?? article.data.publishedAt).getTime());
	return new Date(Math.max(...dates)).toISOString().slice(0, 10);
}

export const GET: APIRoute = async () => {
	const [articles, tags] = await Promise.all([getAllArticles(), getAllTags()]);
	const entries: Array<{ loc: string; lastmod?: string }> = [
		{ loc: '/' },
		{ loc: '/articles' },
		{ loc: '/topics' },
		{ loc: '/about' },
		{ loc: '/editorial-standards' },
		{ loc: '/contact' },
		{ loc: '/privacy' },
	];

	for (const category of categories) {
		const categoryArticles = articles.filter((article) => article.data.category === category.slug);
		entries.push({
			loc: `/categories/${category.slug}`,
			lastmod: latestArticleDate(categoryArticles),
		});
	}

	for (const topic of topics) {
		const topicArticles = articles.filter((article) => {
			if ((topic.matchCategories as readonly string[]).includes(article.data.category)) {
				return true;
			}
			return article.data.tags.some((tag) =>
				topic.matchTags.includes(tag.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-')),
			);
		});
		entries.push({
			loc: `/topics/${topic.slug}`,
			lastmod: latestArticleDate(topicArticles),
		});
	}

	for (const tag of tags) {
		const tagArticles = articles.filter((article) => {
			return article.data.tags.some(
				(value) =>
					value
						.toLowerCase()
						.normalize('NFKD')
						.replace(/[\u0300-\u036f]/g, '')
						.replace(/[^a-z0-9]+/g, '-')
						.replace(/^-+|-+$/g, '') === tag.slug,
			);
		});
		entries.push({
			loc: `/tags/${tag.slug}`,
			lastmod: latestArticleDate(tagArticles),
		});
	}

	for (const article of articles) {
		const localUrl = absoluteUrl(articlePath(article));
		// A cross-posted article points its canonical elsewhere; keep only
		// self-canonical article URLs in the sitemap.
		if (article.data.canonicalUrl && article.data.canonicalUrl !== localUrl) {
			continue;
		}
		entries.push({
			loc: articlePath(article),
			lastmod: articleLastModified(article),
		});
	}

	const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries
	.map(
		(entry) =>
			`  <url>\n    <loc>${escapeXml(absoluteUrl(entry.loc))}</loc>${
				entry.lastmod ? `\n    <lastmod>${escapeXml(entry.lastmod)}</lastmod>` : ''
			}\n  </url>`,
	)
	.join('\n')}
</urlset>
`;

	return new Response(body, {
		headers: {
			'Content-Type': 'application/xml; charset=utf-8',
			'Cache-Control': 'public, max-age=3600',
		},
	});
};
