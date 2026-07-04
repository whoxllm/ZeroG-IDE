/* ==========================================================================
   ANTIGRAVITY — SAMPLE WORKSPACE
   A small in-memory project so the explorer, tabs and editor have real
   content to show. Purely for the look & feel demo.
   ========================================================================== */

const WORKSPACE_NAME = 'my-app';

/* File tree: folders are objects, files are `null` leaves. */
const FILE_TREE = {
	'src': {
		'components': {
			'Header.tsx': null,
			'Sidebar.tsx': null,
		},
		'app.ts': null,
		'styles.css': null,
	},
	'public': {
		'index.html': null,
		'favicon.svg': null,
	},
	'package.json': null,
	'README.md': null,
	'.gitignore': null,
};

/* File contents keyed by their path in the tree. */
const FILE_CONTENTS = {
	'src/app.ts': {
		lang: 'typescript',
		lines: [
			['com', '// Entry point for the Antigravity demo app'],
			['', ''],
			['plain', ['key:import', ' { ', 'plain:createApp', ' } ', 'key:from', ' ', 'str:\'./core\'', ';']],
			['plain', ['key:import', ' ', 'plain:Header', ' ', 'key:from', ' ', 'str:\'./components/Header\'', ';']],
			['', ''],
			['plain', ['key:const', ' ', 'plain:app', ' = ', 'fn:createApp', '({']],
			['plain', ['  ', 'plain:root', ': ', 'str:\'#root\'', ',']],
			['plain', ['  ', 'plain:mount', ': [', 'plain:Header', '],']],
			['plain', ['});']],
			['', ''],
			['plain', ['plain:app', '.', 'fn:start', '();']],
		],
	},
	'src/styles.css': {
		lang: 'css',
		lines: [
			['com', '/* Global styles */'],
			['plain', ['tag::root', ' {']],
			['plain', ['  ', 'plain:--accent', ': ', 'num:#3794ff', ';']],
			['plain', ['}']],
			['', ''],
			['plain', ['tag:body', ' {']],
			['plain', ['  ', 'plain:margin', ': ', 'num:0', ';']],
			['plain', ['  ', 'plain:background', ': ', 'num:#1e1e1e', ';']],
			['plain', ['}']],
		],
	},
	'package.json': {
		lang: 'json',
		lines: [
			['plain', ['{']],
			['plain', ['  ', 'str:"name"', ': ', 'str:"my-app"', ',']],
			['plain', ['  ', 'str:"version"', ': ', 'str:"1.0.0"', ',']],
			['plain', ['  ', 'str:"scripts"', ': {']],
			['plain', ['    ', 'str:"dev"', ': ', 'str:"vite"', ',']],
			['plain', ['    ', 'str:"build"', ': ', 'str:"vite build"']],
			['plain', ['  }']],
			['plain', ['}']],
		],
	},
	'README.md': {
		lang: 'markdown',
		lines: [
			['tag', '# my-app'],
			['', ''],
			['plain', 'A demo project running inside the Antigravity workbench.'],
			['', ''],
			['tag', '## Getting started'],
			['', ''],
			['plain', 'Ask the agent on the right to build something for you.'],
		],
	},
};

/* Icon class resolution — mirrors the vscode seti icon theme conventions. */
function iconClassFor(name) {
	const lower = name.toLowerCase();
	if (lower === 'license' || lower === 'license.txt') { return 'license-name-file-icon'; }
	if (lower === '.gitignore') { return 'ignore-lang-file-icon'; }
	const ext = lower.split('.').pop();
	const byExt = {
		ts: 'typescript-lang-file-icon',
		tsx: 'typescriptreact-lang-file-icon',
		js: 'javascript-lang-file-icon',
		jsx: 'javascriptreact-lang-file-icon',
		html: 'html-lang-file-icon',
		css: 'css-lang-file-icon',
		json: 'json-lang-file-icon',
		py: 'python-lang-file-icon',
		md: 'markdown-lang-file-icon',
		go: 'go-lang-file-icon',
		rs: 'rust-lang-file-icon',
		sh: 'shellscript-lang-file-icon',
		yml: 'yaml-lang-file-icon',
		yaml: 'yaml-lang-file-icon',
		svg: 'svg-ext-file-icon',
		png: 'png-ext-file-icon',
		jpg: 'jpg-ext-file-icon',
	};
	return byExt[ext] || 'default-file-icon';
}
