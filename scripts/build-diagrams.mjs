import { copyFile, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderExcalidraw, diagramOutputPath, diagramSourcePath } from './lib/render-excalidraw.mjs';

const rootDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const manifestPath = path.join(rootDirectory, 'src', 'data', 'diagrams', 'manifest.json');
const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));

if (!Array.isArray(manifest)) {
	throw new Error('Diagram manifest must be an array');
}

const publicDirectory = path.join(rootDirectory, 'public', 'diagrams');
await mkdir(publicDirectory, { recursive: true });

let renderedCount = 0;
let copiedCount = 0;

for (const entry of manifest) {
	const sourcePath = diagramSourcePath(rootDirectory, entry);
	const outputPath = diagramOutputPath(rootDirectory, entry);

	if (entry.sourceType === 'excalidraw') {
		const scene = JSON.parse(await readFile(sourcePath, 'utf8'));
		const svg = renderExcalidraw(scene, {
			slug: entry.slug,
			title: entry.title,
			description: entry.description,
		});
		await writeFile(outputPath, svg, 'utf8');
		renderedCount += 1;
	} else if (entry.sourceType === 'svg' || entry.sourceType === 'raster') {
		await copyFile(sourcePath, outputPath);
		copiedCount += 1;
	} else {
		throw new Error(`Unknown diagram sourceType "${entry.sourceType}" for ${entry.slug}`);
	}
}

const outputFiles = (await readdir(publicDirectory)).sort();
console.log(
	`Diagrams built: ${renderedCount} rendered from Excalidraw, ${copiedCount} copied; ${outputFiles.length} files in public/diagrams.`,
);
