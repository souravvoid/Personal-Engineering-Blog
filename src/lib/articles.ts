import { getCollection, type CollectionEntry } from 'astro:content';
import { getCategory, type CategorySlug } from '../data/categories';
import { featuredSlugs } from '../data/featured';
import popularityData from '../data/popularity.json';
import { getTopic } from '../data/topics';

export type Article = CollectionEntry<'articles'>;
export type PopularityRange = 'weekly' | 'monthly' | 'allTime';

interface TagInfo {
	slug: string;
	name: string;
}

interface PopularityEntry {
	weekly?: number;
	monthly?: number;
	allTime?: number;
}

interface PopularityData {
	generatedAt: string | null;
	source: string | null;
	articles: Record<string, PopularityEntry>;
}

const popularity = popularityData as PopularityData;

function byPublishedDateDescending(a: Article, b: Article): number {
	return b.data.publishedAt.getTime() - a.data.publishedAt.getTime();
}

export function slugifyTag(value: string): string {
	return value
		.toLowerCase()
		.normalize('NFKD')
		.replace(/[\u0300-\u036f]/g, '')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '');
}

export async function getAllArticles(options: { includeDrafts?: boolean } = {}): Promise<Article[]> {
	const articles = await getCollection('articles');
	const visible = options.includeDrafts
		? [...articles]
		: articles.filter((article) => !article.data.draft);

	return visible.sort(byPublishedDateDescending);
}

export async function getFeaturedArticles(): Promise<Article[]> {
	const articles = await getAllArticles();

	if (featuredSlugs.length === 0) {
		return articles.filter((article) => article.data.featured);
	}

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
				`Featured article "${slug}" was not found in published src/content/articles.`,
			);
		}

		return article;
	});
}

export async function getArticlesByCategory(category: CategorySlug): Promise<Article[]> {
	const articles = await getAllArticles();
	return articles.filter((article) => article.data.category === category);
}

export function getArticleTags(article: Article): TagInfo[] {
	const seen = new Set<string>();

	return article.data.tags.flatMap((tag) => {
		const slug = slugifyTag(tag);
		if (!slug || seen.has(slug)) {
			return [];
		}
		seen.add(slug);
		return [{ slug, name: tag.trim() }];
	});
}

export async function getAllTags(): Promise<Array<TagInfo & { count: number }>> {
	const articles = await getAllArticles();
	const tagMap = new Map<string, TagInfo & { count: number }>();

	for (const article of articles) {
		for (const tag of getArticleTags(article)) {
			const existing = tagMap.get(tag.slug);
			if (existing) {
				existing.count += 1;
			} else {
				tagMap.set(tag.slug, { ...tag, count: 1 });
			}
		}
	}

	return [...tagMap.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export async function getArticlesByTag(tagSlug: string): Promise<Article[]> {
	const articles = await getAllArticles();
	return articles.filter((article) => getArticleTags(article).some((tag) => tag.slug === tagSlug));
}

export async function getArticlesByTopic(topicSlug: string): Promise<Article[]> {
	const topic = getTopic(topicSlug);
	const articles = await getAllArticles();

	return articles.filter((article) => {
		if (topic.matchCategories.includes(article.data.category)) {
			return true;
		}

		return getArticleTags(article).some((tag) => topic.matchTags.includes(tag.slug));
	});
}

export function getReadingTime(article: Article): number {
	const body = (article.body ?? '')
		.replace(/```[\s\S]*?```/g, ' ')
		.replace(/<[^>]+>/g, ' ')
		.replace(/[#>*_`~[\]()|-]+/g, ' ');
	const words = body.trim().split(/\s+/).filter(Boolean).length;
	return Math.max(1, Math.ceil(words / 200));
}

function keywordSet(value: string): Set<string> {
	const stopWords = new Set([
		'about',
		'after',
		'also',
		'and',
		'are',
		'because',
		'been',
		'before',
		'being',
		'between',
		'but',
		'can',
		'could',
		'does',
		'each',
		'from',
		'have',
		'how',
		'into',
		'its',
		'more',
		'most',
		'not',
		'only',
		'other',
		'over',
		'same',
		'should',
		'some',
		'than',
		'that',
		'the',
		'their',
		'them',
		'then',
		'there',
		'these',
		'they',
		'this',
		'those',
		'through',
		'under',
		'what',
		'when',
		'where',
		'which',
		'while',
		'with',
		'without',
		'would',
		'your',
	]);

	return new Set(
		value
			.toLowerCase()
			.normalize('NFKD')
			.replace(/[^a-z0-9\s-]/g, ' ')
			.split(/\s+/)
			.filter((word) => word.length > 3 && !stopWords.has(word)),
	);
}

export async function getRelatedArticles(article: Article, limit = 3): Promise<Article[]> {
	const articles = await getAllArticles();
	const ownTags = new Set(getArticleTags(article).map((tag) => tag.slug));
	const ownKeywords = keywordSet(`${article.data.title} ${article.data.description}`);

	return articles
		.filter((candidate) => candidate.id !== article.id)
		.map((candidate) => {
			const candidateTags = getArticleTags(candidate).map((tag) => tag.slug);
			const sharedTags = candidateTags.filter((tag) => ownTags.has(tag)).length;
			const categoryScore = candidate.data.category === article.data.category ? 2 : 0;
			const candidateKeywords = keywordSet(
				`${candidate.data.title} ${candidate.data.description}`,
			);
			let sharedKeywords = 0;
			for (const word of ownKeywords) {
				if (candidateKeywords.has(word)) {
					sharedKeywords += 1;
				}
			}

			return {
				article: candidate,
				score: categoryScore + sharedTags * 3 + Math.min(sharedKeywords, 4) * 0.5,
			};
		})
		.filter((entry) => entry.score > 0)
		.sort(
			(a, b) =>
				b.score - a.score || byPublishedDateDescending(a.article, b.article),
		)
		.slice(0, limit)
		.map((entry) => entry.article);
}

export async function getAdjacentArticles(article: Article): Promise<{
	newer: Article | undefined;
	older: Article | undefined;
}> {
	const articles = await getAllArticles();
	const index = articles.findIndex((item) => item.id === article.id);

	return {
		newer: index > 0 ? articles[index - 1] : undefined,
		older: index >= 0 && index < articles.length - 1 ? articles[index + 1] : undefined,
	};
}

export function getPopularitySlice(article: Article): Required<PopularityEntry> {
	const entry = popularity.articles[article.id];

	return {
		weekly: entry?.weekly ?? 0,
		monthly: entry?.monthly ?? 0,
		allTime: entry?.allTime ?? 0,
	};
}

export async function getMostReadArticles(
	range: PopularityRange,
	limit = 5,
): Promise<Array<{ article: Article; views: number }>> {
	const articles = await getAllArticles();

	return articles
		.map((article) => ({
			article,
			views: getPopularitySlice(article)[range],
		}))
		.filter((entry) => entry.views > 0)
		.sort(
			(a, b) =>
				b.views - a.views || byPublishedDateDescending(a.article, b.article),
		)
		.slice(0, limit);
}

export function getPopularityMetadata(): { generatedAt: string | null; source: string | null } {
	return { generatedAt: popularity.generatedAt, source: popularity.source };
}

export function getArticleCategory(article: Article) {
	return getCategory(article.data.category);
}

export function articlePath(article: Article): string {
	return `/articles/${article.id}`;
}
