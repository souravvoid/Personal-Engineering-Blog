import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { categorySlugs } from './data/categories';
import { site } from './data/site';

const articles = defineCollection({
	loader: glob({ base: './src/content/articles', pattern: '**/*.{md,mdx}' }),
	schema: z
		.object({
			title: z.string().trim().min(1).max(100),
			description: z.string().trim().min(1).max(200),
			publishedAt: z.coerce.date(),
			updatedAt: z.coerce.date().optional(),
			category: z.enum(categorySlugs),
			tags: z.array(z.string().trim().min(1).max(40)).max(8).default([]),
			author: z.string().trim().min(1).max(80).default(site.author.name),
			featured: z.boolean().default(false),
			draft: z.boolean().default(false),
			coverImage: z.string().trim().min(1).optional(),
			coverImageAlt: z.string().trim().min(1).max(160).optional(),
			canonicalUrl: z.string().url().optional(),
		})
		.refine(
			(article) =>
				!article.updatedAt || article.updatedAt.getTime() >= article.publishedAt.getTime(),
			{
				message: 'updatedAt must be on or after publishedAt.',
				path: ['updatedAt'],
			},
		),
});

export const collections = { articles };
