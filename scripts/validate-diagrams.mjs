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

function decodeEntities(value) {
	return value
		.replaceAll('&amp;', '&')
		.replaceAll('&lt;', '<')
		.replaceAll('&gt;', '>')
		.replaceAll('&quot;', '"')
		.replaceAll('&apos;', "'");
}

function parseAttributes(tag) {
	const attributes = {};
	const pattern = /([A-Za-z_:][\w:.-]*)\s*=\s*"([^"]*)"/g;
	let match;
	while ((match = pattern.exec(tag)) !== null) {
		attributes[match[1]] = match[2];
	}
	return attributes;
}

function estimateLineWidth(text, fontSize, fontFamily) {
	const factor = /mono|JetBrains/i.test(fontFamily) ? 0.62 : 0.6;
	return decodeEntities(text).length * fontSize * factor;
}

function validateSvgTextBudget(contents, label, viewBox) {
	const rects = [...contents.matchAll(/<rect\s+([^>]+?)\/>/g)]
		.map((match) => parseAttributes(match[1]))
		.map((attrs) => ({
			x: Number(attrs.x),
			y: Number(attrs.y),
			width: Number(attrs.width),
			height: Number(attrs.height),
		}))
		.filter(
			(rect) =>
				Number.isFinite(rect.x) &&
				Number.isFinite(rect.y) &&
				rect.width > 40 &&
				rect.height > 12 &&
				!(rect.x === viewBox.x && rect.y === viewBox.y && rect.width === viewBox.width && rect.height === viewBox.height),
		);

	const tokenPattern = /<g\b([^>]*)>|\<\/g>|<text\b([^>]*)>([\s\S]*?)<\/text>/g;
	const groupStack = [];
	let tokenMatch;
	while ((tokenMatch = tokenPattern.exec(contents)) !== null) {
		if (tokenMatch[1] !== undefined) {
			groupStack.push(parseAttributes(tokenMatch[1]));
			continue;
		}
		if (tokenMatch[0] === '</g>') {
			groupStack.pop();
			continue;
		}
		const inherited = Object.assign({}, ...groupStack);
		const attrs = { ...inherited, ...parseAttributes(tokenMatch[2]) };
		const inner = tokenMatch[3];
		const fontSize = Number(attrs['font-size'] ?? 16);
		const fontFamily = attrs['font-family'] ?? '';
		const anchor = attrs['text-anchor'] ?? 'start';
		const tspans = [...inner.matchAll(/<tspan\b([^>]*)>([\s\S]*?)<\/tspan>/g)];
		const lines = tspans.length > 0
			? tspans.map((span) => ({ attrs: { ...attrs, ...parseAttributes(span[1]) }, text: decodeEntities(span[2]) }))
			: [{ attrs, text: decodeEntities(inner.replace(/<[^>]+>/g, '')) }];

		for (const line of lines) {
			const x = Number(line.attrs.x ?? attrs.x);
			const y = Number(line.attrs.y ?? attrs.y);
			if (!Number.isFinite(x) || !Number.isFinite(y)) {
				continue;
			}
			const width = estimateLineWidth(line.text, fontSize, fontFamily);
			const left = anchor === 'middle' ? x - width / 2 : anchor === 'end' ? x - width : x;
			const right = left + width;

			const container = rects
				.filter((rect) => rect.x <= x && x <= rect.x + rect.width && rect.y - fontSize <= y && y <= rect.y + rect.height)
				.sort((a, b) => a.width - b.width)[0];
			const minX = container ? container.x + 8 : viewBox.x;
			const maxX = container ? container.x + container.width - 8 : viewBox.x + viewBox.width;
			const tolerance = fontSize * 0.3;

			if (left < minX - tolerance || right > maxX + tolerance) {
				fail(
					`${label}: text "${line.text.trim().slice(0, 60)}" is about ${Math.round(width)}px wide and exceeds its ${container ? 'container' : 'canvas'} bounds (${Math.round(left)}–${Math.round(right)} vs ${Math.round(minX)}–${Math.round(maxX)}); shorten or wrap the label`,
				);
			}
		}
	}
}

function parseViewBox(contents, label) {
	const match = contents.match(/viewBox\s*=\s*"([^"]+)"/);
	if (!match) {
		fail(`${label}: missing viewBox`);
		return null;
	}
	const values = match[1].trim().split(/[\s,]+/).map(Number);
	if (values.length !== 4 || values.some((value) => !Number.isFinite(value))) {
		fail(`${label}: invalid viewBox "${match[1]}"`);
		return null;
	}
	return { x: values[0], y: values[1], width: values[2], height: values[3] };
}

function pngDimensions(contents) {
	if (contents.length < 24 || !contents.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
		return null;
	}
	return { width: contents.readUInt32BE(16), height: contents.readUInt32BE(20) };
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
	for (const field of ['width', 'height']) {
		if (!Number.isInteger(entry?.[field]) || entry[field] <= 0) {
			fail(`${context}: missing positive integer "${field}" (viewBox or image width)`);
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

	if (entry.sourceType === 'svg' || entry.sourceType === 'excalidraw') {
		const svgFiles = entry.sourceType === 'svg'
			? [[sourcePath, `source ${entry.source}`], [outputPath, `public${entry.src}`]]
			: [[outputPath, `public${entry.src}`]];

		for (const [filePath, label] of svgFiles) {
			if (!(await exists(filePath))) continue;
			await validateXml(filePath, label);
			const contents = await readFile(filePath, 'utf8');
			const viewBox = parseViewBox(contents, label);
			if (viewBox) {
				if (viewBox.width !== entry.width || viewBox.height !== entry.height) {
					fail(`${label}: viewBox ${viewBox.width}x${viewBox.height} does not match manifest ${entry.width}x${entry.height}`);
				}
				if (viewBox.width % 4 !== 0 || viewBox.height % 4 !== 0) {
					fail(`${label}: viewBox dimensions must be on the 4px grid`);
				}
				validateSvgTextBudget(contents, label, viewBox);
			}
		}
	} else if (entry.sourceType === 'raster') {
		for (const [filePath, label] of [[sourcePath, `source ${entry.source}`], [outputPath, `public${entry.src}`]]) {
			if (!(await exists(filePath))) continue;
			await validateRaster(filePath, label);
			const dimensions = pngDimensions(await readFile(filePath));
			if (dimensions && (dimensions.width !== entry.width || dimensions.height !== entry.height)) {
				fail(`${label}: image ${dimensions.width}x${dimensions.height} does not match manifest ${entry.width}x${entry.height}`);
			}
		}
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
