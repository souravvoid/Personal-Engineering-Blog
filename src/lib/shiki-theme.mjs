const yellow = '#FFEB3B';
const red = '#FF5252';
const blue = '#2196F3';
const black = '#000000';

/** @type {import('shiki').ThemeRegistration} */
export const neubrutalistTheme = {
	name: 'neubrutalism',
	type: 'light',
	colors: {
		'editor.background': black,
		'editor.foreground': yellow,
	},
	tokenColors: [
		{
			scope: ['comment', 'punctuation.definition.comment'],
			settings: { foreground: blue },
		},
		{
			scope: [
				'keyword',
				'keyword.control',
				'keyword.operator',
				'storage',
				'storage.type',
				'storage.modifier',
				'operator',
			],
			settings: { foreground: red },
		},
		{
			scope: [
				'string',
				'string.quoted',
				'string.regexp',
				'constant.numeric',
				'constant.language',
				'constant.character',
				'support.constant',
			],
			settings: { foreground: blue },
		},
		{
			scope: [
				'entity.name.function',
				'support.function',
				'meta.function-call',
				'variable.function',
				'entity.name.type',
				'entity.name.class',
				'support.type',
				'support.class',
				'entity.other.inherited-class',
			],
			settings: { foreground: red },
		},
		{
			scope: [
				'variable',
				'variable.other',
				'variable.parameter',
				'meta.definition.variable',
				'punctuation',
			],
			settings: { foreground: yellow },
		},
	],
};
