export interface SearchDocument {
	slug: string;
	title: string;
	description: string;
	category: {
		slug: string;
		name: string;
	};
	publishedAt: string;
	headings: string[];
	text: string;
}

function normalize(value: string): string {
	return value
		.toLowerCase()
		.normalize('NFKD')
		.replace(/[\u0300-\u036f]/g, '');
}

function asSearchPhrase(value: string): string {
	return normalize(value).replace(/[^a-z0-9]+/g, ' ').trim();
}

export function searchArticles(documents: SearchDocument[], query: string): SearchDocument[] {
	const phrase = asSearchPhrase(query);
	const terms = phrase.split(' ').filter(Boolean);

	if (terms.length === 0) {
		return [];
	}

	return documents
		.map((document) => {
			const title = normalize(document.title);
			const description = normalize(document.description);
			const headings = normalize(document.headings.join(' '));
			const category = normalize(document.category.name);
			const text = normalize(document.text);
			const haystack = `${title} ${description} ${headings} ${category} ${text}`;

			let score = 0;

			for (const term of terms) {
				if (!haystack.includes(term)) {
					return { document, score: 0 };
				}

				if (title.includes(term)) score += 8;
				if (description.includes(term)) score += 4;
				if (headings.includes(term)) score += 3;
				if (category.includes(term)) score += 3;
				if (text.includes(term)) score += 1;
			}

			if (title.includes(phrase)) score += 12;
			if (description.includes(phrase)) score += 5;

			return { document, score };
		})
		.filter((result) => result.score > 0)
		.sort(
			(a, b) =>
				b.score - a.score || b.document.publishedAt.localeCompare(a.document.publishedAt),
		)
		.map((result) => result.document);
}
