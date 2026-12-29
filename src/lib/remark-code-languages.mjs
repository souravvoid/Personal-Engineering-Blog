const allowedLanguages = new Set(['python', 'py', 'typescript', 'ts']);

/**
 * Fail the build when an article uses a fenced code block in a language
 * other than Python or TypeScript.
 */
export function remarkRestrictCodeLanguages() {
	return (tree) => {
		const visit = (node) => {
			if (node.type === 'code') {
				const language = (node.lang ?? '').toLowerCase();

				if (!allowedLanguages.has(language)) {
					const location = node.position?.start?.line
						? ` at line ${node.position.start.line}`
						: '';
					const shown = node.lang ? `"${node.lang}"` : 'missing';

					throw new Error(
						`Unsupported code block language ${shown}${location}. Use only Python or TypeScript.`,
					);
				}
			}

			if (Array.isArray(node.children)) {
				for (const child of node.children) {
					visit(child);
				}
			}
		};

		visit(tree);
	};
}
