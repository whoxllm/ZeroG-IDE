/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Microsoft Corporation. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import './media/antigravityChat.css';
import * as dom from '../../../../base/browser/dom.js';
import { localize } from '../../../../nls.js';
import { IConfigurationService } from '../../../../platform/configuration/common/configuration.js';
import { IContextKeyService } from '../../../../platform/contextkey/common/contextkey.js';
import { IContextMenuService } from '../../../../platform/contextview/browser/contextView.js';
import { IHoverService } from '../../../../platform/hover/browser/hover.js';
import { IInstantiationService } from '../../../../platform/instantiation/common/instantiation.js';
import { IKeybindingService } from '../../../../platform/keybinding/common/keybinding.js';
import { IOpenerService } from '../../../../platform/opener/common/opener.js';
import { IThemeService } from '../../../../platform/theme/common/themeService.js';
import { IViewPaneOptions, ViewPane } from '../../../browser/parts/views/viewPane.js';
import { IViewDescriptorService } from '../../../common/views.js';

const $ = dom.$;

/**
 * The Antigravity Chat panel — an agentic chat surface rendered in the
 * auxiliary (secondary) side bar, mirroring the Antigravity look & feel.
 *
 * This ships a rich, self-contained demo of the agent surface (thought
 * process, planner, ran-command blocks, edited-file pills). Wire `runAgent`
 * to a real model/tool loop to make it functional.
 */
export class AntigravityChatViewPane extends ViewPane {

	static readonly ID = 'workbench.view.antigravityChat';

	private history!: HTMLElement;
	private input!: HTMLTextAreaElement;

	constructor(
		options: IViewPaneOptions,
		@IKeybindingService keybindingService: IKeybindingService,
		@IContextMenuService contextMenuService: IContextMenuService,
		@IConfigurationService configurationService: IConfigurationService,
		@IContextKeyService contextKeyService: IContextKeyService,
		@IViewDescriptorService viewDescriptorService: IViewDescriptorService,
		@IInstantiationService instantiationService: IInstantiationService,
		@IOpenerService openerService: IOpenerService,
		@IThemeService themeService: IThemeService,
		@IHoverService hoverService: IHoverService,
	) {
		super(options, keybindingService, contextMenuService, configurationService, contextKeyService, viewDescriptorService, instantiationService, openerService, themeService, hoverService);
	}

	protected override renderBody(container: HTMLElement): void {
		super.renderBody(container);
		container.classList.add('antigravity-chat');

		this.history = dom.append(container, $('.antigravity-chat-history'));
		this.seedConversation();

		const inputArea = dom.append(container, $('.antigravity-input-area'));
		this.renderActionBar(inputArea);

		const box = dom.append(inputArea, $('.antigravity-input-box'));
		this.input = dom.append(box, $('textarea.antigravity-input-text')) as HTMLTextAreaElement;
		this.input.placeholder = localize('antigravity.ask', "Ask anything, or describe a task…");
		this.input.rows = 2;

		const toolbar = dom.append(box, $('.antigravity-input-toolbar'));
		const left = dom.append(toolbar, $('.antigravity-toolbar-left'));
		dom.append(left, this.codicon('add'));
		dom.append(left, $('span', undefined, 'Fast'));
		dom.append(left, $('span', undefined, 'Gemini 3 Pro'));
		const right = dom.append(toolbar, $('.antigravity-toolbar-right'));
		dom.append(right, this.codicon('mic'));
		const send = dom.append(right, this.codicon('arrow-right', 'antigravity-send'));

		this._register(dom.addDisposableListener(this.input, 'keydown', (e: KeyboardEvent) => {
			if (e.key === 'Enter' && !e.shiftKey) {
				e.preventDefault();
				this.submit();
			}
		}));
		this._register(dom.addDisposableListener(send, 'click', () => this.submit()));
	}

	private renderActionBar(parent: HTMLElement): void {
		const bar = dom.append(parent, $('.antigravity-action-bar'));
		const left = dom.append(bar, $('.antigravity-action-left'));
		dom.append(left, this.codicon('file'));
		dom.append(left, $('span', undefined, localize('antigravity.filesChanged', "2 Files With Changes")));
		const right = dom.append(bar, $('.antigravity-action-right'));
		dom.append(right, $('span.antigravity-reject', undefined, localize('antigravity.rejectAll', "Reject all")));
		const accept = dom.append(right, $('button.antigravity-accept', undefined, localize('antigravity.acceptAll', "Accept all")));
		this._register(dom.addDisposableListener(accept, 'click', () => this.clearChanges(bar)));
	}

	private clearChanges(bar: HTMLElement): void {
		bar.textContent = '';
		dom.append(bar, $('.antigravity-action-left', undefined, localize('antigravity.allAccepted', "All changes accepted")));
	}

	// --- message rendering helpers -----------------------------------------

	private codicon(name: string, extra?: string): HTMLElement {
		return $(`span.codicon.codicon-${name}${extra ? '.' + extra : ''}`);
	}

	private userMessage(text: string): HTMLElement {
		return $('.antigravity-user-message', undefined, text);
	}

	private statusLine(iconName: string, text: string): HTMLElement {
		const line = $('.antigravity-status');
		dom.append(line, this.codicon(iconName));
		dom.append(line, $('span', undefined, text));
		return line;
	}

	private thoughtProcess(title: string, content: string): HTMLElement {
		const block = $('.antigravity-thought');
		const chevron = this.codicon('chevron-right');
		const header = dom.append(block, $('.antigravity-thought-header'));
		dom.append(header, chevron);
		dom.append(header, $('span', undefined, localize('antigravity.thought', "Thought process")));
		const body = dom.append(block, $('.antigravity-thought-body'));
		dom.append(body, $('.antigravity-thought-title', undefined, title));
		dom.append(body, $('.antigravity-thought-content', undefined, content));
		this._register(dom.addDisposableListener(header, 'click', () => {
			const expanded = block.classList.toggle('expanded');
			chevron.className = `codicon codicon-chevron-${expanded ? 'down' : 'right'}`;
		}));
		return block;
	}

	private planBlock(title: string, items: readonly [string, string][]): HTMLElement {
		const block = $('.antigravity-plan');
		const header = dom.append(block, $('.antigravity-plan-header'));
		dom.append(header, $('span', undefined, title));
		const list = dom.append(block, $('.antigravity-plan-list'));
		for (const [state, text] of items) {
			const item = dom.append(list, $(`.antigravity-plan-item.${state}`));
			const glyph = state === 'done' ? 'pass-filled' : state === 'active' ? 'loading' : 'circle-large-outline';
			dom.append(item, this.codicon(glyph, state === 'active' ? 'codicon-modifier-spin' : undefined));
			dom.append(item, $('span', undefined, text));
		}
		return block;
	}

	private commandBlock(command: string, output: string): HTMLElement {
		const block = $('.antigravity-cmd');
		const header = dom.append(block, $('.antigravity-cmd-header'));
		dom.append(header, $('span', undefined, localize('antigravity.ranCommand', "Ran background command")));
		dom.append(header, $('span', undefined, localize('antigravity.exitCode', "Exit code 0")));
		const body = dom.append(block, $('.antigravity-cmd-body'));
		dom.append(body, $('.antigravity-cmd-line', undefined, command));
		for (const line of output.split('\n')) {
			dom.append(body, $('.antigravity-cmd-out', undefined, line));
		}
		return block;
	}

	private editedFile(name: string, add: number, rem: number): HTMLElement {
		const el = $('.antigravity-edited-file');
		dom.append(el, this.codicon('file'));
		dom.append(el, $('span', undefined, localize('antigravity.edited', "Edited")));
		dom.append(el, $('strong', undefined, name));
		dom.append(el, $('span.antigravity-diff-add', undefined, `+${add}`));
		dom.append(el, $('span.antigravity-diff-remove', undefined, `-${rem}`));
		dom.append(el, $('.antigravity-spacer'));
		dom.append(el, this.codicon('go-to-file'));
		return el;
	}

	private answer(text: string): HTMLElement {
		return $('.antigravity-answer', undefined, text);
	}

	// --- conversation ------------------------------------------------------

	private seedConversation(): void {
		dom.append(this.history,
			this.userMessage(localize('antigravity.demoPrompt', "Add a header component to the app and wire it up.")),
			this.thoughtProcess(
				localize('antigravity.demoThoughtTitle', "Planning the header component"),
				localize('antigravity.demoThought', "I'll scaffold Header.tsx, import it in app.ts, and register it in the mount array (2 files, ~18 lines).")),
			this.statusLine('search', localize('antigravity.demoAnalyzed', "Analyzed app.ts #L1-11")),
			this.planBlock(localize('antigravity.plan', "Plan"), [
				['done', localize('antigravity.step1', "Scaffold Header.tsx component")],
				['done', localize('antigravity.step2', "Import Header into app.ts")],
				['done', localize('antigravity.step3', "Register Header in mount array")],
				['active', localize('antigravity.step4', "Verify dev server compiles")],
			]),
			this.commandBlock('npm run build', 'vite v5.0.0 building for production...\n✓ 34 modules transformed.\n✓ built in 640ms'),
			this.editedFile('Header.tsx', 14, 0),
			this.editedFile('app.ts', 4, 1),
			this.answer(localize('antigravity.demoAnswer', "Done. I created Header.tsx and wired it into app.ts's mount array. The dev server compiles cleanly. Want navigation links next?")),
		);
	}

	private submit(): void {
		const text = this.input.value.trim();
		if (!text) {
			return;
		}
		this.input.value = '';
		dom.append(this.history, this.userMessage(text));
		this.runAgent(text);
		this.scrollToBottom();
	}

	/**
	 * Scripted agent sequence. Replace the body with a real model/tool loop,
	 * streaming results into the same render helpers above.
	 */
	private runAgent(prompt: string): void {
		const thinking = dom.append(this.history, this.statusLine('loading', localize('antigravity.thinking', "Thinking…")));
		thinking.querySelector('.codicon')?.classList.add('codicon-modifier-spin');
		const steps: (() => void)[] = [
			() => {
				thinking.remove();
				dom.append(this.history, this.thoughtProcess(
					localize('antigravity.workingTitle', "Working on your request"),
					localize('antigravity.working', "Interpreting \"{0}\", inspecting the workspace, and applying the smallest safe change.", prompt)));
			},
			() => dom.append(this.history, this.planBlock(localize('antigravity.planLive', "Plan"), [
				['done', localize('antigravity.understand', "Understand the request")],
				['active', localize('antigravity.draft', "Draft the change")],
				['todo', localize('antigravity.verify', "Verify & summarise")],
			])),
			() => dom.append(this.history, this.answer(
				localize('antigravity.scriptedAnswer', "This is a look & feel demo. Wire runAgent() to your model to make it real."))),
		];
		let i = 0;
		const tick = () => {
			if (i < steps.length) {
				steps[i++]();
				this.scrollToBottom();
				setTimeout(tick, 550);
			}
		};
		setTimeout(tick, 400);
	}

	private scrollToBottom(): void {
		this.history.scrollTop = this.history.scrollHeight;
	}

	override focus(): void {
		super.focus();
		this.input?.focus();
	}
}
