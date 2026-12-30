import path from 'node:path';

export const DIAGRAM_PALETTE = new Set([
	'#f7f1e3',
	'#fffaf0',
	'#eee5d2',
	'#191714',
	'#4f473b',
	'#a99d89',
	'#ffeb3b',
	'#2196f3',
	'#ff5252',
	'transparent',
]);

const FONT_STACKS = {
	1: "'Iowan Old Style', 'Palatino Linotype', 'Book Antiqua', Palatino, Georgia, serif",
	2: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
	3: "'JetBrains Mono Variable', 'JetBrains Mono', ui-monospace, 'SFMono-Regular', Menlo, monospace",
};

const SUPPORTED_TYPES = new Set(['rectangle', 'ellipse', 'line', 'arrow', 'text']);

function escapeXml(value) {
	return String(value)
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;');
}

function round(value) {
	return Math.round(value * 100) / 100;
}

function colorId(color) {
	return color.replace('#', '');
}

function assertColor(color, context) {
	if (typeof color !== 'string' || !DIAGRAM_PALETTE.has(color)) {
		throw new Error(`${context}: colour "${color}" is not in the editorial diagram palette`);
	}
}

function estimateTextWidth(lines, fontSize, fontFamily) {
	const factor = fontFamily === 3 ? 0.62 : fontFamily === 1 ? 0.52 : 0.54;
	return Math.max(...lines.map((line) => line.length), 1) * fontSize * factor;
}

function dashAttributes(element) {
	return element.strokeStyle === 'dashed' ? ` stroke-dasharray="10 7"` : '';
}

function elementBounds(element) {
	if (element.type === 'rectangle' || element.type === 'ellipse' || element.type === 'text') {
		const width =
			element.width ??
			estimateTextWidth(String(element.text ?? '').split('\n'), element.fontSize ?? 16, element.fontFamily ?? 2);
		const height =
			element.height ??
			String(element.text ?? '')
				.split('\n')
				.length *
				(element.fontSize ?? 16) *
				(element.lineHeight ?? 1.25);
		return { minX: element.x, minY: element.y, maxX: element.x + width, maxY: element.y + height };
	}

	if (element.type === 'line' || element.type === 'arrow') {
		const xs = element.points.map(([px]) => element.x + px);
		const ys = element.points.map(([, py]) => element.y + py);
		return { minX: Math.min(...xs), minY: Math.min(...ys), maxX: Math.max(...xs), maxY: Math.max(...ys) };
	}

	throw new Error(`Unsupported Excalidraw element type "${element.type}"`);
}

function renderElement(element, context) {
	const strokeWidth = element.strokeWidth ?? 2;
	assertColor(element.strokeColor, `${context} ${element.id} stroke`);
	if (element.backgroundColor !== undefined) {
		assertColor(element.backgroundColor, `${context} ${element.id} background`);
	}
	const fill = element.backgroundColor && element.backgroundColor !== 'transparent'
		? element.backgroundColor
		: 'none';
	const commonStroke = ` stroke="${element.strokeColor}" stroke-width="${strokeWidth}"${dashAttributes(element)}`;

	if (element.type === 'rectangle') {
		const radius = element.roundness ? Math.min(14, Math.min(element.width, element.height) / 5) : 0;
		return `<rect x="${round(element.x)}" y="${round(element.y)}" width="${round(element.width)}" height="${round(element.height)}" rx="${round(radius)}" fill="${fill}"${commonStroke}/>`;
	}

	if (element.type === 'ellipse') {
		const cx = element.x + element.width / 2;
		const cy = element.y + element.height / 2;
		return `<ellipse cx="${round(cx)}" cy="${round(cy)}" rx="${round(element.width / 2)}" ry="${round(element.height / 2)}" fill="${fill}"${commonStroke}/>`;
	}

	if (element.type === 'line' || element.type === 'arrow') {
		const points = element.points
			.map(([px, py]) => `${round(element.x + px)} ${round(element.y + py)}`)
			.join(' L ');
		const marker =
			element.type === 'arrow' || element.endArrowhead === 'arrow'
				? ` marker-end="url(#arrow-${colorId(element.strokeColor)})"`
				: '';
		return `<path d="M ${points}" fill="none" stroke="${element.strokeColor}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round"${dashAttributes(element)}${marker}/>`;
	}

	if (element.type === 'text') {
		const lines = String(element.text ?? '').split('\n');
		const fontSize = element.fontSize ?? 16;
		const fontFamily = element.fontFamily ?? 2;
		const lineHeight = (element.lineHeight ?? 1.25) * fontSize;
		const width = element.width ?? estimateTextWidth(lines, fontSize, fontFamily);
		const align = element.textAlign ?? 'left';
		const anchor = align === 'center' ? 'middle' : align === 'right' ? 'end' : 'start';
		const anchorX = align === 'center' ? element.x + width / 2 : align === 'right' ? element.x + width : element.x;
		const weight = element.fontWeight ?? 400;
		const letterSpacing = element.letterSpacing
			? ` letter-spacing="${element.letterSpacing}"`
			: '';
		const firstBaseline = element.y + fontSize * 0.82;
		const spans = lines
			.map(
				(line, index) =>
					`<tspan x="${round(anchorX)}" y="${round(firstBaseline + index * lineHeight)}">${escapeXml(line)}</tspan>`,
			)
			.join('');
		return `<text font-family="${FONT_STACKS[fontFamily] ?? FONT_STACKS[2]}" font-size="${fontSize}" font-weight="${weight}" fill="${element.strokeColor}" text-anchor="${anchor}"${letterSpacing}>${spans}</text>`;
	}

	throw new Error(`Unsupported Excalidraw element type "${element.type}"`);
}

/**
 * Render a constrained subset of Excalidraw JSON to a static, palette-only SVG.
 * Supported scene types: rectangle, ellipse, line, arrow, text.
 */
export function renderExcalidraw(scene, { slug, title, description }) {
	if (!scene || scene.type !== 'excalidraw' || !Array.isArray(scene.elements)) {
		throw new Error('Not a valid Excalidraw scene');
	}
	if (!slug || !title || !description) {
		throw new Error('Excalidraw diagram requires slug, title, and description metadata');
	}

	const elements = scene.elements.filter((element) => !element.isDeleted);

	for (const element of elements) {
		if (!SUPPORTED_TYPES.has(element.type)) {
			throw new Error(
				`Unsupported Excalidraw element type "${element.type}" in scene; supported: ${[...SUPPORTED_TYPES].join(', ')}`,
			);
		}
	}

	const bounds = elements.map(elementBounds);
	const padding = 40;
	const minX = Math.floor((Math.min(...bounds.map((box) => box.minX)) - padding) / 4) * 4;
	const minY = Math.floor((Math.min(...bounds.map((box) => box.minY)) - padding) / 4) * 4;
	const maxX = Math.ceil((Math.max(...bounds.map((box) => box.maxX)) + padding) / 4) * 4;
	const maxY = Math.ceil((Math.max(...bounds.map((box) => box.maxY)) + padding) / 4) * 4;
	const width = maxX - minX;
	const height = maxY - minY;

	if (width <= 0 || height <= 0) {
		throw new Error('Excalidraw scene is empty');
	}

	const arrowColors = new Set(
		elements
			.filter((element) => element.type === 'arrow' || element.endArrowhead === 'arrow')
			.map((element) => element.strokeColor),
	);
	const markers = [...arrowColors]
		.map(
			(color) =>
				`<marker id="arrow-${colorId(color)}" viewBox="0 0 10 8" refX="8.5" refY="4" markerWidth="9" markerHeight="7" orient="auto-start-reverse" markerUnits="strokeWidth"><path d="M0,0 L9,4 L0,8 z" fill="${color}"/></marker>`,
		)
		.join('');

	const rendered = elements.map((element) => renderElement(element, title)).join('\n  ');

	return `<?xml version="1.0" encoding="UTF-8"?>
<!-- Generated from an editable Excalidraw source by scripts/build-diagrams.mjs -->
<svg xmlns="http://www.w3.org/2000/svg" viewBox="${minX} ${minY} ${width} ${height}" width="${width}" height="${height}" role="img" aria-labelledby="${slug}-title ${slug}-desc">
  <title id="${slug}-title">${escapeXml(title)}</title>
  <desc id="${slug}-desc">${escapeXml(description)}</desc>
  <defs>${markers}</defs>
  <rect x="${minX}" y="${minY}" width="${width}" height="${height}" fill="#f7f1e3"/>
  ${rendered}
</svg>
`;
}

export function diagramOutputPath(rootDirectory, manifestEntry) {
	return path.join(rootDirectory, 'public', manifestEntry.src.replace(/^\//, ''));
}

export function diagramSourcePath(rootDirectory, manifestEntry) {
	return path.join(rootDirectory, 'src', 'data', 'diagrams', manifestEntry.source);
}
