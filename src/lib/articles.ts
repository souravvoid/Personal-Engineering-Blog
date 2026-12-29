import { getCollection, type CollectionEntry } from 'astro:content';
import { getCategory, type CategorySlug } from '../data/categories';
import { featuredSlugs } from '../data/featured';

export type Article = CollectionEntry<'articles'>;

function byPublishedDateDescending(a: Article, b: Article): number {
	return b.data.publishedAt.getTime() - a.data.publishedAt.getTime();
}

export async function getAllArticles(): Promise<Article[]> {
	const articles = await getCollection('articles');
	return articles.sort(byPublishedDateDescending);
}

export async function getFeaturedArticles(): Promise<Article[]> {
	if (featuredSlugs.length === 0) {
		return [];
	}

	const articles = await getAllArticles();
	const articlesBySlug = new Map(articles.map((article) => [article.id, article]));
	const seen = new Set<string>();

	return featuredSlugs.map((slug) => {
		if (seen.has(slug)) {
			throw new Error(`Featured article "${slug}" is listed more than once.`);
		}
		seen.add(slug);

		const article = articlesBySlug.get(slug);
		if (!article) {
			throw new Error(
				`Featured article "${slug}" was not found in src/content/articles.`,
			);
		}

		return article;
	});
}

export async function getArticlesByCategory(category: CategorySlug): Promise<Article[]> {
	const articles = await getAllArticles();
	return articles.filter((article) => article.data.category === category);
}

export function getArticleCategory(article: Article) {
	return getCategory(article.data.category);
}

export function articlePath(article: Article): string {
	return `/articles/${article.id}`;
}
