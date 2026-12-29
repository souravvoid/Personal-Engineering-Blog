import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const contentDirectory = path.resolve('src/content/articles');
const allowedLanguages = new Set(['python', 'py', 'typescript', 'ts']);
const articleExtensions = new Set(['.md', '.mdx']);

async function findArticles(directory) {
	let entries;

	try {
		entries = await readdir(directory, { withFileTypes: true });
	} catch (error) {
		if (error?.code === 'ENOENT') {
			return [];
		}
		throw error;
	}

	const files = [];

	for (const entry of entries) {
		const fullPath = path.join(directory, entry.name);

		if (entry.isDirectory()) {
			files.push(...(await findArticles(fullPath)));
		} else if (entry.isFile() && articleExtensions.has(path.extname(entry.name))) {
			files.push(fullPath);
		}
	}

	return files.sort();
}

function validateCodeFences(contents) {
	const errors = [];
	const lines = contents.split(/\r?\n/);
	let openFence = null;

	for (let index = 0; index < lines.length; index += 1) {
		const line = lines[index] ?? '';
		const lineNumber = index + 1;

		if (!openFence) {
			const opening = line.match(/^\s*(`{3,}|~{3,})\s*([^\s`]*)/);

			if (!opening) {
				continue;
			}

			const marker = opening[1] ?? '';
			const language = (opening[2] ?? '').toLowerCase();

			if (!allowedLanguages.has(language)) {
				const shown = language ? `"${language}"` : 'missing';
				errors.push(
					`line ${lineNumber}: unsupported code block language ${shown}; use only Python or TypeScript`,
				);
			}

			openFence = {
				character: marker[0],
				length: marker.length,
				line: lineNumber,
			};
			continue;
		}

		const closing = line.match(/^\s*(`{3,}|~{3,})\s*$/);

		if (
			closing &&
			closing[1]?.[0] === openFence.character &&
			closing[1].length >= openFence.length
		) {
			openFence = null;
		}
	}

	if (openFence) {
		errors.push(`line ${openFence.line}: code fence was never closed`);
	}

	return errors;
}

const articles = await findArticles(contentDirectory);
const allErrors = [];

for (const file of articles) {
	const contents = await readFile(file, 'utf8');
	const errors = validateCodeFences(contents);

	for (const error of errors) {
		allErrors.push(`${path.relative(process.cwd(), file)} ${error}`);
	}
}

if (allErrors.length > 0) {
	console.error('Content validation failed:');
	for (const error of allErrors) {
		console.error(`  - ${error}`);
	}
	process.exit(1);
}

const count = articles.length;
console.log(`Content validation passed: ${count} ${count === 1 ? 'article' : 'articles'}.`);
