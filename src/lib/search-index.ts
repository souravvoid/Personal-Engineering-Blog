import { getAllArticles, getArticleCategory, getArticleTags } from './articles';
import type { SearchDocument } from './search';

function stripInlineMarkdown(value: string): string {
	return value.replace(/[*_`~[\]]/g, '').trim();
}

function extractHeadings(markdown: string): string[] {
	const headings: string[] = [];
	let openFenceCharacter: string | null = null;

	for (const line of markdown.split(/\r?\n/)) {
		const fence = line.match(/^\s*(`{3,}|~{3,})/);

		if (fence?.[1]) {
			const character = fence[1][0] ?? '`';

			if (openFenceCharacter === null) {
				openFenceCharacter = character;
			} else if (openFenceCharacter === character) {
				openFenceCharacter = null;
			}
			continue;
		}

		if (openFenceCharacter !== null) {
			continue;
		}

		const heading = line.match(/^#{1,6}\s+(.+)$/);
		if (heading?.[1]) {
			headings.push(stripInlineMarkdown(heading[1]));
		}
	}

	return headings.filter(Boolean);
}

function toPlainText(markdown: string): string {
	return markdown
		.replace(/^import\s.+$/gm, ' ')
		.replace(/^export\s.+$/gm, ' ')
		.replace(/```[^\n]*\n?([\s\S]*?)```/g, '$1')
		.replace(/<[^>]+>/g, ' ')
		.replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
		.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
		.replace(/[#>*_`~|-]+/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();
}

export async function buildSearchIndex(): Promise<SearchDocument[]> {
	const articles = await getAllArticles();

	return articles.map((article) => {
		const category = getArticleCategory(article);
		const source = article.body ?? '';

		return {
			slug: article.id,
			title: article.data.title,
			description: article.data.description,
			category: {
				slug: category.slug,
				name: category.name,
			},
			tags: getArticleTags(article),
			publishedAt: article.data.publishedAt.toISOString(),
			headings: extractHeadings(source),
			text: toPlainText(source),
		};
	});
}
