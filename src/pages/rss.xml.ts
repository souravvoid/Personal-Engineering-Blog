import type { APIRoute } from 'astro';
import { site } from '../data/site';
import { articlePath, getAllArticles, getArticleCategory } from '../lib/articles';
import { absoluteUrl } from '../lib/seo';

function escapeXml(value: string): string {
	return value
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&apos;');
}

function plainExcerpt(markdown: string, limit = 480): string {
	const plain = markdown
		.replace(/^import\s.+$/gm, ' ')
		.replace(/^export\s.+$/gm, ' ')
		.replace(/```[\s\S]*?```/g, ' ')
		.replace(/<[^>]+>/g, ' ')
		.replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
		.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
		.replace(/[#>*_`~|-]+/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();

	if (plain.length <= limit) return plain;
	return `${plain.slice(0, limit).replace(/\s+\S*$/, '')}…`;
}

export const GET: APIRoute = async () => {
	const articles = await getAllArticles();
	const lastBuildDate = articles[0]
		? (articles[0].data.updatedAt ?? articles[0].data.publishedAt).toUTCString()
		: new Date().toUTCString();

	const items = articles
		.map((article) => {
			const category = getArticleCategory(article);
			const link = absoluteUrl(articlePath(article));
			const categories = [category.name, ...article.data.tags]
				.filter(Boolean)
				.map((value) => `      <category>${escapeXml(value)}</category>`)
				.join('\n');

			return `    <item>
      <title>${escapeXml(article.data.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <description>${escapeXml(article.data.description)}</description>
      <content:encoded><![CDATA[<p>${escapeXml(plainExcerpt(article.body ?? ''))}</p>]]></content:encoded>
      <pubDate>${article.data.publishedAt.toUTCString()}</pubDate>
      <dc:creator>${escapeXml(article.data.author)}</dc:creator>
${categories}
    </item>`;
		})
		.join('\n');

	const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>${escapeXml(site.title)}</title>
    <link>${escapeXml(site.url)}</link>
    <description>${escapeXml(site.description)}</description>
    <language>en</language>
    <lastBuildDate>${lastBuildDate}</lastBuildDate>
    <atom:link href="${escapeXml(absoluteUrl('/rss.xml'))}" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;

	return new Response(body, {
		headers: {
			'Content-Type': 'application/rss+xml; charset=utf-8',
			'Cache-Control': 'public, max-age=3600',
		},
	});
};
