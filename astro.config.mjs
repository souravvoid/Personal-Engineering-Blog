// @ts-check
import { unified } from '@astrojs/markdown-remark';
import mdx from '@astrojs/mdx';
import { defineConfig } from 'astro/config';
import { remarkRestrictCodeLanguages } from './src/lib/remark-code-languages.mjs';
import { neubrutalistTheme } from './src/lib/shiki-theme.mjs';

// https://astro.build/config
export default defineConfig({
	build: {
		format: 'file',
	},
	integrations: [mdx()],
	markdown: {
		processor: unified({
			remarkPlugins: [remarkRestrictCodeLanguages],
		}),
		shikiConfig: {
			theme: neubrutalistTheme,
			wrap: true,
		},
	},
});
