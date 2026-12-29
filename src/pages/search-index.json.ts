import type { APIRoute } from 'astro';
import { buildSearchIndex } from '../lib/search-index';

export const GET: APIRoute = async () => {
	const documents = await buildSearchIndex();

	return new Response(JSON.stringify(documents), {
		headers: {
			'Content-Type': 'application/json; charset=utf-8',
		},
	});
};
