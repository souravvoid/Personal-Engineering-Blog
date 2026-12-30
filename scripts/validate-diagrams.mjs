import { spawnSync } from 'node:child_process';
import { access, readFile, readdir } from 'node:fs/promises';
import path from 'node:path';

const rootDirectory = process.cwd();
const diagramsDirectory = path.join(rootDirectory, 'src', 'data', 'diagrams');
const publicDiagramsDirectory = path.join(rootDirectory, 'public', 'diagrams');
const articlesDirectory = path.join(rootDirectory, 'src', 'content', 'articles');
const manifestPath = path.join(diagramsDirectory, 'manifest.json');

const allowedSourceTypes = new Set(['excalidraw', 'svg', 'raster']);
const requiredEntryFields = ['slug', 'src', 'source', 'sourceType', 'title', 'description', 'article'];
const errors = [];

function fail(message) {
	errors.push(message);
}

async function exists(filePath) {
	try {
		await access(filePath);
		return true;
	} catch {
		return false;
	}
}

async function validateXml(filePath, label) {
	const contents = await readFile(filePath, 'utf8');
	const stripped = contents
		.replace(/<\?xml[\s\S]*?\?>/g, '')
		.replace(/<!--[\s\S]*?-->/g, '')
		.replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, '')
		.replace(/<!DOCTYPE[\s\S]*?>/g, '');

	const tagPattern = /<(\/?)([A-Za-z_][\w:.-]*)((?:"[^"]*"|'[^']*'|[^>"'])*?)(\/?)>/g;
	const stack = [];
	let match;
	let tagCount = 0;

	while ((match = tagPattern.exec(stripped)) !== null) {
		tagCount += 1;
		const [, closingSlash, name, rawAttributes, selfClosing] = match;

		if (!closingSlash && rawAttributes.trim()) {
			const attributePattern = /([A-Za-z_:][\w:.-]*)(?:\s*=\s*(?:"[^"]*"|'[^']*'))?/g;
			let attributeMatch;
			while ((attributeMatch = attributePattern.exec(rawAttributes)) !== null) {
				if (!attributeMatch[0].includes('=')) {
					fail(`${label}: attribute "${attributeMatch[1]}" in <${name}> is missing a quoted value`);
				}
			}
		}

		if (closingSlash) {
			const open = stack.pop();
			if (open !== name) {
				fail(`${label}: closing tag </${name}> does not match <${open ?? 'nothing'}>`);
			}
		} else if (!selfClosing) {
			stack.push(name);
		}
	}

	if (tagCount === 0) {
		fail(`${label}: no XML elements found`);
	}
	if (stack.length > 0) {
		fail(`${label}: unclosed XML element(s): ${stack.join(', ')}`);
	}

	if (/%%/.test(contents)) {
		fail(`${label}: contains raw Mermaid "%%" comment syntax`);
	}
	if (/<arrow\b/.test(contents)) {
		fail(`${label}: contains non-standard <arrow> element`);
	}
	if (/data-theme-config/.test(contents)) {
		fail(`${label}: contains unsupported data-theme-config block`);
	}
	if (/height\s*=\s*["']auto["']/.test(contents)) {
		fail(`${label}: uses invalid height="auto" attribute`);
	}
	if (/<script\b/i.test(contents)) {
		fail(`${label}: must be static SVG without scripts`);
	}
	if (/\son[a-z]+\s*=/i.test(contents)) {
		fail(`${label}: must not contain inline event handlers`);
	}
	if (/href\s*=\s*["']https?:/i.test(contents) || /href\s*=\s*["']\/\//i.test(contents)) {
		fail(`${label}: must not reference external resources`);
	}
	if (!/<svg\b/.test(contents)) {
		fail(`${label}: missing root <svg> element`);
	}
	if (!/viewBox\s*=\s*["'][^"']+["']/.test(contents)) {
		fail(`${label}: missing viewBox for responsive sizing`);
	}
	if (!/role\s*=\s*["']img["']/.test(contents)) {
		fail(`${label}: missing role="img"`);
	}
	if (!/<title\b/.test(contents)) {
		fail(`${label}: missing <title>`);
	}
	if (!/<desc\b/.test(contents)) {
		fail(`${label}: missing <desc>`);
	}
	if (!/aria-labelledby\s*=\s*["'][^"']+["']/.test(contents)) {
		fail(`${label}: missing aria-labelledby`);
	}

	const xmllint = spawnSync('xmllint', ['--noout', filePath], { encoding: 'utf8' });
	if (xmllint.error?.code !== 'ENOENT') {
		if (xmllint.status !== 0) {
			fail(`${label}: xmllint rejected XML: ${(xmllint.stderr || xmllint.stdout || '').trim()}`);
		}
	}
}

async function validateRaster(filePath, label) {
	const contents = await readFile(filePath);
	if (contents.length === 0) {
		fail(`${label}: file is empty`);
		return;
	}
	const isPng = contents.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
	const isJpeg = contents[0] === 0xff && contents[1] === 0xd8;
	const isWebp =
		contents.subarray(0, 4).toString('ascii') === 'RIFF' &&
		contents.subarray(8, 12).toString('ascii') === 'WEBP';
	if (!isPng && !isJpeg && !isWebp) {
		fail(`${label}: raster source is not a valid PNG, JPEG, or WebP file`);
	}
}

let manifest;
try {
	manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
} catch (error) {
	fail(`manifest.json could not be read: ${error.message}`);
	manifest = [];
}

if (!Array.isArray(manifest)) {
	fail('manifest.json must be an array');
	manifest = [];
}

const seenSlugs = new Set();
const seenSources = new Set();
const manifestSources = new Map();

for (const [index, entry] of manifest.entries()) {
	const context = `manifest[${index}]${entry?.slug ? ` (${entry.slug})` : ''}`;

	for (const field of requiredEntryFields) {
		if (typeof entry?.[field] !== 'string' || entry[field].trim() === '') {
			fail(`${context}: missing required string field "${field}"`);
		}
	}
	if (seenSlugs.has(entry.slug)) {
		fail(`${context}: duplicate slug`);
	}
	seenSlugs.add(entry.slug);

	if (!allowedSourceTypes.has(entry.sourceType)) {
		fail(`${context}: unsupported sourceType "${entry.sourceType}"`);
	} else {
		const expectedExtension = { excalidraw: '.excalidraw', svg: '.svg', raster: null }[entry.sourceType];
		if (expectedExtension && !entry.source.endsWith(expectedExtension)) {
			fail(`${context}: source "${entry.source}" must end with ${expectedExtension}`);
		}
	}

	const sourceStem = path.basename(entry.source, path.extname(entry.source));
	const sourceExtension = path.extname(entry.source);
	const outputExtension = entry.sourceType === 'raster' ? sourceExtension : '.svg';
	const expectedSrc = `/diagrams/${sourceStem}${outputExtension}`;
	if (entry.src !== expectedSrc) {
		fail(`${context}: src must be "${expectedSrc}" to match the source filename`);
	}
	if (seenSources.has(entry.src)) {
		fail(`${context}: duplicate src`);
	}
	seenSources.add(entry.src);

	const sourcePath = path.join(diagramsDirectory, entry.source);
	const outputPath = path.join(rootDirectory, 'public', entry.src.replace(/^\//, ''));
	manifestSources.set(entry.src, entry);

	if (!(await exists(sourcePath))) {
		fail(`${context}: source file not found at src/data/diagrams/${entry.source}`);
	}
	if (!(await exists(outputPath))) {
		fail(`${context}: built asset not found at public${entry.src} (run npm run diagrams:build)`);
	}

	if (entry.sourceType === 'excalidraw' && (await exists(sourcePath))) {
		try {
			const scene = JSON.parse(await readFile(sourcePath, 'utf8'));
			if (scene.type !== 'excalidraw' || !Array.isArray(scene.elements)) {
				fail(`${context}: source is not a valid Excalidraw scene`);
			}
		} catch (error) {
			fail(`${context}: invalid Excalidraw JSON (${error.message})`);
		}
	}
}

// Every source and built SVG/raster must satisfy the static format checks.
for (const entry of manifest) {
	const sourcePath = path.join(diagramsDirectory, entry.source);
	const outputPath = path.join(rootDirectory, 'public', entry.src.replace(/^\//, ''));
	if (entry.sourceType === 'svg') {
		if (await exists(sourcePath)) await validateXml(sourcePath, `source ${entry.source}`);
		if (await exists(outputPath)) await validateXml(outputPath, `public${entry.src}`);
	} else if (entry.sourceType === 'raster') {
		if (await exists(sourcePath)) await validateRaster(sourcePath, `source ${entry.source}`);
		if (await exists(outputPath)) await validateRaster(outputPath, `public${entry.src}`);
	} else if (entry.sourceType === 'excalidraw' && (await exists(outputPath))) {
		await validateXml(outputPath, `public${entry.src}`);
	}
}

// No stale or orphaned files in public/diagrams.
if (await exists(publicDiagramsDirectory)) {
	const publicFiles = await readdir(publicDiagramsDirectory);
	for (const file of publicFiles) {
		if (!manifestSources.has(`/diagrams/${file}`)) {
			fail(`public/diagrams/${file} is not listed in manifest.json (orphaned diagram asset)`);
		}
	}
}

// Manifest entries must belong to an existing article and be referenced there.
const referencedSources = new Set();
for (const entry of manifest) {
	const articlePath = path.join(articlesDirectory, `${entry.article}.mdx`);
	if (!(await exists(articlePath))) {
		fail(`manifest ${entry.slug}: article "${entry.article}.mdx" does not exist`);
		continue;
	}

	const article = await readFile(articlePath, 'utf8');
	const srcPattern = /src\s*=\s*["'](\/diagrams\/[^"']+)["']/g;
	const articleSources = new Set();
	let match;
	while ((match = srcPattern.exec(article)) !== null) {
		articleSources.add(match[1]);
		referencedSources.add(match[1]);
	}

	if (!articleSources.has(entry.src)) {
		fail(`manifest ${entry.slug}: ${entry.src} is not referenced in ${entry.article}.mdx`);
	}
	if (/<img\b[^>]*src\s*=\s*["']\/diagrams\//.test(article)) {
		fail(`${entry.article}.mdx: uses raw <img> for a diagram; use <Diagram> instead`);
	}
}

// Every diagram path in article content must be registered and built.
const articleFiles = (await readdir(articlesDirectory)).filter((file) => /\.(md|mdx)$/.test(file));
for (const file of articleFiles) {
	const contents = await readFile(path.join(articlesDirectory, file), 'utf8');
	const srcPattern = /["'](\/diagrams\/[^"']+)["']/g;
	let match;
	while ((match = srcPattern.exec(contents)) !== null) {
		if (!manifestSources.has(match[1])) {
			fail(`${file}: references unregistered diagram ${match[1]}`);
		}
	}

	const diagramPattern = /<Diagram\b([\s\S]*?)\/>/g;
	while ((match = diagramPattern.exec(contents)) !== null) {
		const props = match[1];
		if (!/\bsrc\s*=\s*["']\/diagrams\/[^"']+["']/.test(props)) {
			fail(`${file}: <Diagram> is missing a valid src`);
		}
		if (!/\balt\s*=\s*["'][^"']+["']/.test(props)) {
			fail(`${file}: <Diagram> is missing non-empty alt text`);
		}
	}
}

if (errors.length > 0) {
	console.error('Diagram validation failed:');
	for (const error of errors) {
		console.error(`  - ${error}`);
	}
	process.exit(1);
}

console.log(
	`Diagram validation passed: ${manifest.length} manifest entries, ${referencedSources.size} article references, ${articleFiles.length} article${articleFiles.length === 1 ? '' : 's'} checked.`,
);
