export const categories = [
	{
		slug: 'system-design',
		name: 'System Design',
		description:
			'How real systems are put together: queues, storage, caching, consistency, and the trade-offs that decide what survives production.',
	},
	{
		slug: 'operating-systems',
		name: 'Operating Systems',
		description:
			'How the machine actually runs: processes, scheduling, memory, filesystems, and the costs hiding beneath an abstraction.',
	},
	{
		slug: 'ai-engineering',
		name: 'AI Engineering',
		description:
			'How to build reliable products around models: retrieval, context, evaluation, tool use, and the failures that show up in production.',
	},
] as const;

export type Category = (typeof categories)[number];
export type CategorySlug = Category['slug'];

export const categorySlugs = categories.map((category) => category.slug) as [
	CategorySlug,
	...CategorySlug[],
];

export function getCategory(slug: CategorySlug): Category {
	const category = categories.find((item) => item.slug === slug);

	if (!category) {
		throw new Error(`Unknown category "${slug}".`);
	}

	return category;
}
