import type { CategorySlug } from './categories';

export interface Topic {
	slug: string;
	name: string;
	description: string;
	intro: readonly string[];
	matchCategories: readonly CategorySlug[];
	matchTags: readonly string[];
}

export const topics: readonly Topic[] = [
	{
		slug: 'backend-engineering',
		name: 'Backend Engineering',
		description:
			'How production services are built and kept healthy: queues, caching, APIs, reliability, and the unglamorous details that decide whether a system holds up.',
		intro: [
			'Backend engineering is where correctness meets traffic. A design that works on one request has to keep working when workers crash, dependencies time out, and queues grow faster than they drain.',
			'These guides focus on concrete mechanisms and trade-offs you can apply to real services, with examples in Python and TypeScript.',
		],
		matchCategories: [],
		matchTags: ['backend-engineering'],
	},
	{
		slug: 'python',
		name: 'Python',
		description:
			'Practical Python for services, automation, and data work — from language mechanics to the patterns that keep larger codebases readable.',
		intro: [
			'Python rewards clear, direct code, but production services still need deliberate handling of concurrency, typing, packaging, and failure modes.',
			'These notes cover Python patterns and internals that matter once a script becomes a service or a shared tool.',
		],
		matchCategories: [],
		matchTags: ['python'],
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
		matchCategories: ['ai-engineering'],
		matchTags: ['ai-engineering'],
	},
	{
		slug: 'distributed-systems',
		name: 'Distributed Systems',
		description:
			'Replication, consensus, consistency, and partial failure — the ideas behind systems that coordinate across machines without pretending the network is reliable.',
		intro: [
			'Distributed systems force explicit choices about consistency, ordering, retries, and failure detection. The goal is not to remove failure, but to decide what the system guarantees when it happens.',
			'These guides explain core distributed-systems concepts through concrete designs and production trade-offs.',
		],
		matchCategories: [],
		matchTags: ['distributed-systems'],
	},
	{
		slug: 'system-design',
		name: 'System Design',
		description:
			'How real systems are put together: queues, storage, caching, consistency, and the trade-offs that decide what survives production.',
		intro: [
			'System design is the practice of connecting components under real constraints: traffic, latency, cost, and the inevitable failure of something in the path.',
			'These guides walk through designs from first principles to the trade-offs that matter in production.',
		],
		matchCategories: ['system-design'],
		matchTags: ['system-design'],
	},
	{
		slug: 'databases',
		name: 'Databases',
		description:
			'Storage engines, indexing, transactions, query planning, and the operational choices that keep data correct and fast as it grows.',
		intro: [
			'Databases are where most systems keep their source of truth. Understanding indexes, transactions, and isolation makes performance and correctness decisions much less mysterious.',
			'These guides cover database internals and practical schema, query, and operations advice.',
		],
		matchCategories: [],
		matchTags: ['databases'],
	},
] as const;

export function getTopic(slug: string): Topic {
	const topic = topics.find((item) => item.slug === slug);

	if (!topic) {
		throw new Error(`Unknown topic "${slug}".`);
	}

	return topic;
}
