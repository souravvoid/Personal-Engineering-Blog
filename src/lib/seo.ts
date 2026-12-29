import { site } from '../data/site';
import type { Category } from '../data/categories';
import { articlePath, getReadingTime, type Article } from './articles';

export interface BreadcrumbItem {
	name: string;
	path: string;
}

type JsonLdObject = Record<string, unknown>;

export function normalizePathname(pathname: string): string {
	let normalized = pathname.replace(/\/index\.html$/i, '/').replace(/\.html$/i, '');

	if (!normalized.startsWith('/')) {
		normalized = `/${normalized}`;
	}

	if (normalized.length > 1) {
		normalized = normalized.replace(/\/+$/g, '');
	}

	return normalized || '/';
}

export function absoluteUrl(pathname: string): string {
	if (/^https?:\/\//i.test(pathname)) {
		return pathname;
	}

	return new URL(pathname, site.url).href;
}

export function canonicalUrlForPathname(pathname: string): string {
	return absoluteUrl(normalizePathname(pathname));
}

export function webSiteJsonLd(): JsonLdObject {
	return {
		'@context': 'https://schema.org',
		'@type': 'WebSite',
		name: site.title,
		url: site.url,
		description: site.description,
		inLanguage: site.locale,
		potentialAction: {
			'@type': 'SearchAction',
			target: {
				'@type': 'EntryPoint',
				urlTemplate: `${site.url}/search?q={search_term_string}`,
			},
			'query-input': 'required name=search_term_string',
		},
	};
}

export function personJsonLd(): JsonLdObject {
	return {
		'@context': 'https://schema.org',
		'@type': 'Person',
		name: site.author.name,
		url: absoluteUrl('/about'),
		description: site.author.bio,
		sameAs: [site.github.url, site.linkedin.url],
	};
}

export function webPageJsonLd(options: {
	name: string;
	description: string;
	path: string;
}): JsonLdObject {
	return {
		'@context': 'https://schema.org',
		'@type': 'WebPage',
		name: options.name,
		description: options.description,
		url: absoluteUrl(options.path),
		inLanguage: site.locale,
		isPartOf: {
			'@type': 'WebSite',
			name: site.title,
			url: site.url,
		},
	};
}

export function breadcrumbJsonLd(items: BreadcrumbItem[]): JsonLdObject {
	return {
		'@context': 'https://schema.org',
		'@type': 'BreadcrumbList',
		itemListElement: items.map((item, index) => ({
			'@type': 'ListItem',
			position: index + 1,
			name: item.name,
			item: absoluteUrl(item.path),
		})),
	};
}

export function blogPostingJsonLd(article: Article, category: Category): JsonLdObject {
	const path = articlePath(article);
	const canonical = article.data.canonicalUrl ?? absoluteUrl(path);
	const image = article.data.coverImage
		? absoluteUrl(article.data.coverImage)
		: absoluteUrl('/og-default.png');
	const readingMinutes = getReadingTime(article);
	const modified = article.data.updatedAt ?? article.data.publishedAt;

	return {
		'@context': 'https://schema.org',
		'@type': 'BlogPosting',
		headline: article.data.title,
		description: article.data.description,
		url: canonical,
		mainEntityOfPage: {
			'@type': 'WebPage',
			'@id': canonical,
		},
		datePublished: article.data.publishedAt.toISOString(),
		dateModified: modified.toISOString(),
		inLanguage: site.locale,
		image: [image],
		articleSection: category.name,
		keywords: article.data.tags.length > 0 ? article.data.tags.join(', ') : undefined,
		wordCount: (article.body ?? '').trim().split(/\s+/).filter(Boolean).length,
		timeRequired: `PT${readingMinutes}M`,
		author: {
			'@type': 'Person',
			name: article.data.author,
			url: absoluteUrl('/about'),
			description: site.author.bio,
			sameAs: [site.github.url, site.linkedin.url],
		},
		publisher: {
			'@type': 'Person',
			name: site.author.name,
			url: absoluteUrl('/about'),
		},
		isPartOf: {
			'@type': 'Blog',
			name: site.title,
			url: site.url,
		},
	};
}

export function collectionPageJsonLd(options: {
	name: string;
	description: string;
	path: string;
	articles: Article[];
}): JsonLdObject {
	return {
		'@context': 'https://schema.org',
		'@type': 'CollectionPage',
		name: options.name,
		description: options.description,
		url: absoluteUrl(options.path),
		isPartOf: {
			'@type': 'WebSite',
			name: site.title,
			url: site.url,
		},
		mainEntity: {
			'@type': 'ItemList',
			numberOfItems: options.articles.length,
			itemListElement: options.articles.map((article, index) => ({
				'@type': 'ListItem',
				position: index + 1,
				url: absoluteUrl(articlePath(article)),
				name: article.data.title,
			})),
		},
	};
}
