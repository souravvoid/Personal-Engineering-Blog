export const categories = [
	{
		slug: 'system-design',
		name: 'System Design',
		description:
			'How real systems are put together: queues, storage, caching, consistency, and the trade-offs that decide what survives production.',
		intro: [
			'System design is the practice of connecting components under real constraints: traffic, latency, cost, and the inevitable failure of something in the path.',
			'These guides walk through designs from first principles to the trade-offs that matter in production, with runnable Python and TypeScript examples where they help.',
		],
	},
	{
		slug: 'operating-systems',
		name: 'Operating Systems',
		description:
			'How the machine actually runs: processes, scheduling, memory, filesystems, and the costs hiding beneath an abstraction.',
		intro: [
			'Operating systems sit between the code we write and the hardware that executes it. Understanding processes, memory, scheduling, and I/O explains why applications behave the way they do under load.',
			'These notes connect kernel and runtime mechanics to the everyday decisions of backend engineers.',
		],
	},
	{
		slug: 'ai-engineering',
		name: 'AI Engineering',
		description:
			'How to build reliable products around models: retrieval, context, evaluation, tool use, and the failures that show up in production.',
		intro: [
			'Shipping an AI feature is mostly an engineering problem: grounding outputs, measuring quality, handling latency and cost, and designing for failure.',
			'These guides cover the system around the model, where most production reliability is won or lost.',
		],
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
