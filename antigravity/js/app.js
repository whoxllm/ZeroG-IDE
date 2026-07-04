/* ==========================================================================
   ANTIGRAVITY — WORKBENCH APP
   Builds the full interface and wires up the interactions that make it feel
   alive: explorer navigation, editor tabs, a mock terminal, the settings
   modal and the signature agentic "Antigravity Chat" panel.
   ========================================================================== */

/* --- tiny DOM helper --- */
function el(tag, attrs = {}, children = []) {
	const node = document.createElement(tag);
	for (const [k, v] of Object.entries(attrs)) {
		if (v == null) { continue; }
		if (k === 'class') { node.className = v; }
		else if (k === 'style') { node.setAttribute('style', v); }
		else if (k.startsWith('on') && typeof v === 'function') { node.addEventListener(k.slice(2), v); }
		else { node.setAttribute(k, v); }
	}
	const kids = Array.isArray(children) ? children : [children];
	for (const c of kids) {
		if (c == null) { continue; }
		node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
	}
	return node;
}

function icon(name, extra = '') {
	return el('i', { class: `codicon codicon-${name} ${extra}`.trim() });
}

function fileIcon(name) {
	return el('span', { class: `file-icon ${iconClassFor(name)}` });
}

/* --- application state --- */
const appState = {
	activeView: 'files',
	expandedFolders: new Set(['src']),
	openTabs: ['src/app.ts', 'README.md'],
	activeTab: 'src/app.ts',
	dirtyTabs: new Set(['src/app.ts']),
	explorerFocused: true,
	settingsOpen: false,
	layout: { sidebar: 250, terminal: 200, aiPanel: 380 },
};

/* ==========================================================================
   TITLE BAR
   ========================================================================== */
function renderTitleBar() {
	const menus = ['File', 'Edit', 'Selection', 'View', 'Go', 'Run', 'Terminal', 'Help'];
	const left = el('div', { class: 'titlebar-left' }, [
		el('div', { class: 'app-icon' }, 'A'),
		...menus.map(m => el('div', { class: 'menubar-item' }, m)),
	]);
	const center = el('div', { class: 'titlebar-center' }, `${WORKSPACE_NAME} — Antigravity`);
	const right = el('div', { class: 'titlebar-right' }, [
		el('div', { class: 'layout-controls' }, [
			el('span', { class: 'agent-manager-text' }, 'Open Agent Manager'),
			icon('layout-sidebar-left'),
			icon('layout-panel'),
			icon('layout-sidebar-right'),
			icon('layout-centered'),
			icon('search'),
		]),
		el('div', { class: 'titlebar-divider' }, '|'),
		el('div', { class: 'layout-controls' }, [
			icon('chrome-maximize'),
			icon('settings-gear', ''),
			el('div', { class: 'layout-controls', style: 'gap:2px; cursor:pointer;', onclick: openSettings }, [
				el('div', { class: 'avatar-circle' }, 'A'),
				icon('chevron-down'),
			]),
		]),
		el('div', { class: 'system-controls' }, [
			icon('chrome-minimize'),
			icon('chrome-restore'),
			icon('chrome-close'),
		]),
	]);
	return el('div', { class: 'titlebar' }, [left, center, right]);
}

/* ==========================================================================
   ACTIVITY BAR
   ========================================================================== */
function renderActivityBar() {
	const top = [
		{ id: 'files', icon: 'files', badge: 2 },
		{ id: 'search', icon: 'search' },
		{ id: 'scm', icon: 'source-control' },
		{ id: 'debug', icon: 'debug-alt' },
		{ id: 'remote', icon: 'remote-explorer' },
		{ id: 'ext', icon: 'extensions' },
		{ id: 'agent', icon: 'sparkle' },
	];
	const bottom = [
		{ id: 'account', icon: 'account', onclick: openSettings },
		{ id: 'settings', icon: 'settings-gear', onclick: openSettings },
	];
	const make = (d) => {
		const children = [icon(d.icon, 'activity-icon')];
		if (d.badge) { children.push(el('div', { class: 'activity-badge' }, String(d.badge))); }
		return el('div', {
			class: `activity-icon-container ${d.id === appState.activeView ? 'active' : ''}`,
			title: d.id,
			onclick: d.onclick || (() => { appState.activeView = d.id; renderApp(); }),
		}, children);
	};
	return el('div', { class: 'activitybar' }, [
		el('div', { class: 'activity-group' }, top.map(make)),
		el('div', { class: 'activity-group' }, bottom.map(make)),
	]);
}

/* ==========================================================================
   SIDE BAR / EXPLORER
   ========================================================================== */
function renderSidebar() {
	const header = el('div', { class: 'sidebar-header' }, [
		el('span', { class: 'sidebar-title' }, 'Explorer'),
		el('div', { class: 'sidebar-actions' }, [icon('ellipsis')]),
	]);

	const sectionHeader = el('div', { class: 'tree-section-header' }, [
		icon('chevron-down'),
		el('span', {}, WORKSPACE_NAME.toUpperCase()),
		el('div', { class: 'tree-section-actions' }, [
			icon('new-file'), icon('new-folder'), icon('refresh'), icon('collapse-all'),
		]),
	]);

	const tree = el('div', { class: `file-tree ${appState.explorerFocused ? 'focused' : ''}` });
	buildTree(FILE_TREE, '', 0, tree);

	const body = el('div', { class: 'sidebar-body' }, [sectionHeader, tree]);
	return el('div', { class: 'sidebar', style: `width:${appState.layout.sidebar}px;` }, [header, body]);
}

function buildTree(node, prefix, depth, container) {
	// Folders first, then files — both alphabetically, matching the explorer.
	const entries = Object.entries(node);
	const folders = entries.filter(([, v]) => v !== null);
	const files = entries.filter(([, v]) => v === null);
	const indent = 8 + depth * 12;

	for (const [name, child] of folders) {
		const path = prefix ? `${prefix}/${name}` : name;
		const expanded = appState.expandedFolders.has(path);
		container.appendChild(el('div', {
			class: 'file-item',
			style: `padding-left:${indent}px;`,
			onclick: () => { toggleFolder(path); },
		}, [
			icon(expanded ? 'chevron-down' : 'chevron-right'),
			icon('folder' + (expanded ? '-opened' : ''), 'folder-icon'),
			el('span', {}, name),
		]));
		if (expanded) { buildTree(child, path, depth + 1, container); }
	}

	for (const [name] of files) {
		const path = prefix ? `${prefix}/${name}` : name;
		const selected = appState.activeTab === path;
		container.appendChild(el('div', {
			class: `file-item ${selected ? 'selected' : ''}`,
			style: `padding-left:${indent}px;`,
			onclick: () => openFile(path),
		}, [
			el('span', { class: 'twisty-spacer' }),
			fileIcon(name),
			el('span', {}, name),
		]));
	}
}

function toggleFolder(path) {
	if (appState.expandedFolders.has(path)) { appState.expandedFolders.delete(path); }
	else { appState.expandedFolders.add(path); }
	renderApp();
}

/* ==========================================================================
   EDITOR (tabs + code view)
   ========================================================================== */
function baseName(path) { return path.split('/').pop(); }

function renderEditorGroup() {
	const tabs = el('div', { class: 'tabs-container' }, appState.openTabs.map(path => {
		const active = path === appState.activeTab;
		const dirty = appState.dirtyTabs.has(path);
		return el('div', {
			class: `tab ${active ? 'active' : ''} ${dirty ? 'dirty' : ''}`,
			onclick: () => { appState.activeTab = path; appState.explorerFocused = false; renderApp(); },
		}, [
			fileIcon(baseName(path)),
			el('span', { class: 'tab-name' }, baseName(path)),
			el('div', {
				class: 'tab-actions',
				onclick: (e) => { e.stopPropagation(); closeTab(path); },
			}, [
				el('div', { class: 'tab-dirty-dot' }),
				icon('close'),
			]),
		]);
	}));

	const body = el('div', { class: 'editor-body' }, [renderBreadcrumbs(), renderCode()]);
	return el('div', { class: 'editor-group' }, [tabs, body]);
}

function renderBreadcrumbs() {
	if (!appState.activeTab) { return el('div', { class: 'breadcrumbs' }); }
	const parts = appState.activeTab.split('/');
	const crumbs = [];
	parts.forEach((p, i) => {
		crumbs.push(el('span', {}, p));
		if (i < parts.length - 1) { crumbs.push(icon('chevron-right')); }
	});
	return el('div', { class: 'breadcrumbs' }, crumbs);
}

function renderCode() {
	const path = appState.activeTab;
	const file = path && FILE_CONTENTS[path];
	if (!file) {
		return el('div', { class: 'welcome-view' }, [
			el('div', { class: 'welcome-logo' }, 'A'),
			el('div', {}, 'Antigravity'),
			el('div', { style: 'font-size:12px;' }, 'Open a file, or ask the agent to build something.'),
		]);
	}
	const gutter = el('div', { class: 'code-gutter' },
		file.lines.map((_, i) => el('div', {}, String(i + 1))));
	const content = el('div', { class: 'code-content' }, file.lines.map(renderLine));
	return el('div', { class: 'code-view' }, [gutter, content]);
}

function renderLine([type, value]) {
	const line = el('div', {});
	if (value === '') { line.appendChild(el('span', {}, '​')); return line; }
	if (typeof value === 'string') {
		line.appendChild(el('span', { class: type !== 'plain' ? `tok-${type}` : '' }, value));
		return line;
	}
	// tokenised line: array of "type:text" or raw strings
	for (const seg of value) {
		if (typeof seg === 'string' && seg.includes(':')) {
			const idx = seg.indexOf(':');
			const t = seg.slice(0, idx);
			const txt = seg.slice(idx + 1);
			line.appendChild(el('span', { class: `tok-${t}` }, txt));
		} else {
			line.appendChild(el('span', {}, seg));
		}
	}
	return line;
}

function openFile(path) {
	if (!appState.openTabs.includes(path)) { appState.openTabs.push(path); }
	appState.activeTab = path;
	appState.explorerFocused = true;
	renderApp();
}

function closeTab(path) {
	appState.openTabs = appState.openTabs.filter(t => t !== path);
	appState.dirtyTabs.delete(path);
	if (appState.activeTab === path) {
		appState.activeTab = appState.openTabs[appState.openTabs.length - 1] || null;
	}
	renderApp();
}

/* ==========================================================================
   TERMINAL / BOTTOM PANEL
   ========================================================================== */
function renderTerminal() {
	const tabs = ['Problems', 'Output', 'Debug Console', 'Terminal', 'Ports'].map(t =>
		el('div', { class: `panel-tab ${t === 'Terminal' ? 'active' : ''}` }, t));
	const actions = el('div', { class: 'panel-actions' }, [
		el('div', { class: 'terminal-dropdown' }, [icon('terminal-bash'), el('span', {}, 'bash'), icon('chevron-down')]),
		icon('plus'), icon('split-horizontal'), icon('trash'), icon('chevron-up'), icon('close'),
	]);
	const body = el('div', { class: 'panel-body', id: 'terminal-body' }, [
		el('div', { class: 'term-line' }, [
			el('span', { class: 'term-prompt-user' }, `user@antigravity`),
			el('span', {}, ':'),
			el('span', { class: 'term-prompt-path' }, `~/${WORKSPACE_NAME}`),
			el('span', {}, '$ npm run dev'),
		]),
		el('div', { class: 'term-line' }, '  VITE v5.0.0  ready in 312 ms'),
		el('div', { class: 'term-line' }, '  ➜  Local:   http://localhost:5173/'),
		el('div', { class: 'term-line' }, [
			el('span', { class: 'term-prompt-user' }, `user@antigravity`),
			el('span', {}, ':'),
			el('span', { class: 'term-prompt-path' }, `~/${WORKSPACE_NAME}`),
			el('span', {}, '$ '),
			el('span', { class: 'term-cursor' }),
		]),
	]);
	return el('div', { class: 'panel', style: `height:${appState.layout.terminal}px;` }, [
		el('div', { class: 'panel-header' }, [el('div', { class: 'panel-tabs' }, tabs), actions]),
		body,
	]);
}

/* ==========================================================================
   ANTIGRAVITY CHAT (agentic AI panel)
   ========================================================================== */
function renderAIPanel() {
	const header = el('div', { class: 'ai-header' }, [
		el('span', {}, 'Antigravity Chat'),
		el('div', { class: 'ai-header-actions' }, [icon('add'), icon('history'), icon('ellipsis')]),
	]);

	const history = el('div', { class: 'ai-chat-history', id: 'ai-chat-history' });
	seedConversation(history);

	const actionBar = el('div', { class: 'ai-action-bar' }, [
		el('div', { class: 'ai-action-left' }, [icon('arrow-left'), icon('file'), el('span', {}, '2 Files With Changes')]),
		el('div', { class: 'ai-action-right' }, [
			el('span', { class: 'reject-text' }, 'Reject all'),
			el('button', { class: 'accept-btn' }, 'Accept all'),
			icon('chevron-up'),
		]),
	]);

	const inputBox = el('div', { class: 'input-box' }, [
		el('textarea', {
			class: 'input-text',
			id: 'ai-input',
			placeholder: 'Ask anything, or describe a task…',
			onkeydown: (e) => {
				if (e.key === 'Enter' && !e.shiftKey) {
					e.preventDefault();
					const v = e.target.value.trim();
					if (v) { submitQuery(v); e.target.value = ''; }
				}
			},
		}),
		el('div', { class: 'toolbar-bottom' }, [
			el('div', { class: 'toolbar-left' }, [
				icon('add'),
				el('span', {}, [icon('zap'), 'Fast']),
				el('span', {}, [icon('chevron-up'), 'Gemini 3 Pro']),
			]),
			el('div', { class: 'toolbar-right' }, [
				icon('mic'),
				el('i', { class: 'codicon codicon-arrow-right send-btn', onclick: () => {
					const input = document.getElementById('ai-input');
					const v = input.value.trim();
					if (v) { submitQuery(v); input.value = ''; }
				} }),
			]),
		]),
	]);

	const inputArea = el('div', { class: 'ai-input-area' }, [actionBar, inputBox]);
	return el('div', { class: 'ai-panel', style: `width:${appState.layout.aiPanel}px;` }, [header, history, inputArea]);
}

/* Builds a collapsible "thought process" block. */
function thoughtProcess(title, htmlContent, expanded = false) {
	const block = el('div', { class: `thought-process ${expanded ? 'expanded' : ''}` });
	const chev = icon('chevron-right');
	const header = el('div', { class: 'thought-header', onclick: () => {
		block.classList.toggle('expanded');
		chev.className = block.classList.contains('expanded')
			? 'codicon codicon-chevron-down' : 'codicon codicon-chevron-right';
	} }, [chev, el('span', {}, 'Thought process')]);
	const body = el('div', { class: 'thought-body' }, [
		el('div', { class: 'thought-title' }, title),
		Object.assign(el('div', { class: 'thought-content' }), { innerHTML: htmlContent }),
	]);
	if (expanded) { chev.className = 'codicon codicon-chevron-down'; }
	block.append(header, body);
	return block;
}

function statusLine(iconName, textNodes) {
	return el('div', { class: 'ai-status-text' }, [icon(iconName), ...textNodes]);
}

function progressBlock(title, items) {
	const list = el('div', { class: 'progress-list' }, items.map(([state, text]) => {
		const glyph = state === 'done' ? 'pass-filled' : state === 'active' ? 'loading' : 'circle-large-outline';
		return el('div', { class: `progress-item ${state === 'done' ? 'done' : ''}` }, [
			icon(glyph, state === 'active' ? 'spin' : ''),
			el('span', {}, text),
		]);
	}));
	return el('div', { class: 'progress-block' }, [
		el('div', { class: 'progress-header' }, [el('span', {}, title), icon('chevron-up')]),
		list,
	]);
}

function editedFile(name, add, rem) {
	return el('div', { class: 'ai-edited-file', onclick: () => openFile(name) }, [
		icon('file'),
		el('span', {}, 'Edited'),
		fileIcon(baseName(name)),
		el('strong', {}, baseName(name)),
		el('span', { class: 'diff-add' }, `+${add}`),
		el('span', { class: 'diff-remove' }, `-${rem}`),
		el('div', { class: 'spacer' }),
		icon('go-to-file'),
	]);
}

function commandBlock(command, output) {
	return el('div', { class: 'ai-cmd-block' }, [
		el('div', { class: 'ai-cmd-header' }, [
			el('span', {}, 'Ran background command'),
			el('span', {}, ['Relocate', icon('link-external')]),
		]),
		el('div', { class: 'ai-cmd-body' }, [
			el('div', { class: 'ai-cmd-line' }, [el('span', { class: 'term-cmd-tok' }, command), icon('copy')]),
			...output.split('\n').map(l => el('div', { class: 'term-out' }, l)),
		]),
		el('div', { class: 'ai-cmd-footer' }, [
			el('span', {}, ['Always run', icon('chevron-up')]),
			el('span', {}, 'Exit code 0'),
		]),
	]);
}

function markdown(html) {
	return Object.assign(el('div', { class: 'ai-message ai-markdown' }), { innerHTML: html });
}

function userMessage(text) {
	return el('div', { class: 'user-message' }, text);
}

/* A pre-built conversation showcasing every Antigravity chat component. */
function seedConversation(history) {
	history.append(
		userMessage('Add a header component to the app and wire it up.'),
		thoughtProcess(
			'Planning the header component',
			'The user wants a reusable <span class="highlight">Header</span> component. I\'ll scaffold '
			+ '<span class="highlight">src/components/Header.tsx</span>, import it in '
			+ '<span class="highlight">src/app.ts</span>, and register it in the mount array. '
			+ '<span class="stats">2 files · ~18 lines</span>',
			false,
		),
		statusLine('search', ['Analyzed ', fileIcon('app.ts'), el('strong', {}, 'app.ts'),
			el('span', { style: 'color:var(--text-muted);' }, ' #L1-11')]),
		progressBlock('Plan', [
			['done', 'Scaffold Header.tsx component'],
			['done', 'Import Header into app.ts'],
			['done', 'Register Header in mount array'],
			['active', 'Verify dev server compiles'],
		]),
		commandBlock('npm run build', 'vite v5.0.0 building for production...\n✓ 34 modules transformed.\ndist/index.html  0.41 kB\n✓ built in 640ms'),
		editedFile('src/components/Header.tsx', 14, 0),
		editedFile('src/app.ts', 4, 1),
		markdown(
			'<p>Done. I created <strong>Header.tsx</strong> and wired it into '
			+ '<code>app.ts</code>\'s mount array. The dev server compiles cleanly.</p>'
			+ '<p>Want me to add navigation links or styling to the header next?</p>',
		),
	);
}

/* A new query runs a short scripted agent sequence. */
function submitQuery(text) {
	const history = document.getElementById('ai-chat-history');
	history.appendChild(userMessage(text));

	const thinking = statusLine('loading spin', [el('span', {}, 'Thinking…')]);
	history.appendChild(thinking);
	history.scrollTop = history.scrollHeight;

	const steps = [
		() => { thinking.replaceWith(thoughtProcess('Working on your request',
			`I\'ll interpret <span class="highlight">"${escapeHtml(text)}"</span>, inspect the workspace, and apply the smallest safe change.`, true)); },
		() => history.appendChild(statusLine('search', ['Scanned workspace ', el('strong', {}, `${countFiles(FILE_TREE)} files`)])),
		() => history.appendChild(progressBlock('Plan', [
			['done', 'Understand the request'],
			['active', 'Draft the change'],
			['todo', 'Verify & summarise'],
		])),
		() => history.appendChild(markdown(
			`<p>Here\'s my plan for <strong>${escapeHtml(text)}</strong>. This is a look &amp; feel demo, so `
			+ 'wire this up to your model of choice in <code>submitQuery()</code> to make it real.</p>')),
	];
	let i = 0;
	const tick = () => {
		if (i < steps.length) {
			steps[i++]();
			history.scrollTop = history.scrollHeight;
			setTimeout(tick, 550);
		}
	};
	setTimeout(tick, 400);
}

function countFiles(node) {
	let n = 0;
	for (const v of Object.values(node)) { n += v === null ? 1 : countFiles(v); }
	return n;
}

function escapeHtml(s) {
	return s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

/* ==========================================================================
   STATUS BAR
   ========================================================================== */
function renderStatusBar() {
	const left = el('div', { class: 'statusbar-left' }, [
		el('div', { class: 'statusbar-remote' }, [icon('remote')]),
		el('div', { class: 'statusbar-item' }, [icon('source-control'), el('span', {}, 'main*')]),
		el('div', { class: 'statusbar-item' }, [
			el('span', { class: 'status-error' }, [icon('error'), '0']),
			el('span', { class: 'status-warning' }, [icon('warning'), '0']),
		]),
	]);
	const right = el('div', { class: 'statusbar-right' }, [
		el('div', { class: 'statusbar-item' }, 'Ln 1, Col 1'),
		el('div', { class: 'statusbar-item' }, 'Spaces: 2'),
		el('div', { class: 'statusbar-item' }, 'UTF-8'),
		el('div', { class: 'statusbar-item' }, [icon('sparkle'), el('span', {}, 'Antigravity')]),
		el('div', { class: 'statusbar-item' }, [icon('bell')]),
	]);
	return el('div', { class: 'statusbar' }, [left, right]);
}

/* ==========================================================================
   SETTINGS MODAL
   ========================================================================== */
function openSettings() { appState.settingsOpen = true; renderApp(); }
function closeSettings() { appState.settingsOpen = false; renderApp(); }

function renderSettingsModal() {
	const keyInput = el('input', {
		class: 'settings-input', type: 'password',
		value: localStorage.getItem('ag_api_key') || '', placeholder: 'AIza…',
	});
	return el('div', { class: 'modal-overlay', onclick: (e) => { if (e.target.classList.contains('modal-overlay')) { closeSettings(); } } }, [
		el('div', { class: 'modal-container' }, [
			el('div', { class: 'modal-header' }, [
				el('h3', {}, 'Antigravity Settings'),
				el('i', { class: 'codicon codicon-close modal-close', onclick: closeSettings }),
			]),
			el('div', { class: 'modal-body' }, [
				el('div', { class: 'settings-group' }, [
					el('label', {}, 'Model API Key'),
					keyInput,
					el('div', { class: 'settings-hint' }, [
						'Stored only in this browser\'s localStorage. Bring your own key.',
					]),
				]),
			]),
			el('div', { class: 'modal-footer' }, [
				el('button', { class: 'secondary-btn', onclick: closeSettings }, 'Cancel'),
				el('button', { class: 'accept-btn', onclick: () => {
					localStorage.setItem('ag_api_key', keyInput.value.trim());
					closeSettings();
				} }, 'Save'),
			]),
		]),
	]);
}

/* ==========================================================================
   RESIZERS
   ========================================================================== */
function resizer(kind, key, invert = false) {
	return el('div', {
		class: `resizer resizer-${kind}`,
		onmousedown: (e) => startResize(e, key, kind, invert),
	});
}

function startResize(e, key, kind, invert) {
	e.preventDefault();
	const startPos = kind === 'v' ? e.clientX : e.clientY;
	const startSize = appState.layout[key];
	const resizerEl = e.currentTarget;
	resizerEl.classList.add('dragging');
	const onMove = (ev) => {
		const pos = kind === 'v' ? ev.clientX : ev.clientY;
		let delta = pos - startPos;
		if (invert) { delta = -delta; }
		appState.layout[key] = Math.max(120, Math.min(800, startSize + delta));
		renderApp();
	};
	const onUp = () => {
		document.removeEventListener('mousemove', onMove);
		document.removeEventListener('mouseup', onUp);
	};
	document.addEventListener('mousemove', onMove);
	document.addEventListener('mouseup', onUp);
}

/* ==========================================================================
   ROOT RENDER
   ========================================================================== */
function renderApp() {
	const root = document.getElementById('root');
	root.innerHTML = '';
	root.appendChild(renderTitleBar());
	root.appendChild(el('div', { class: 'main-workspace' }, [
		renderActivityBar(),
		renderSidebar(),
		resizer('v', 'sidebar'),
		el('div', { class: 'editor-terminal-container' }, [
			renderEditorGroup(),
			resizer('h', 'terminal', true),
			renderTerminal(),
		]),
		resizer('v', 'aiPanel', true),
		renderAIPanel(),
	]));
	root.appendChild(renderStatusBar());
	if (appState.settingsOpen) { root.appendChild(renderSettingsModal()); }
}

document.addEventListener('DOMContentLoaded', renderApp);
if (document.readyState !== 'loading') { renderApp(); }
