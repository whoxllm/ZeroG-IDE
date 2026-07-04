/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Microsoft Corporation. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import { Codicon } from '../../../../base/common/codicons.js';
import { localize, localize2 } from '../../../../nls.js';
import { Action2, registerAction2 } from '../../../../platform/actions/common/actions.js';
import { ServicesAccessor } from '../../../../platform/instantiation/common/instantiation.js';
import { SyncDescriptor } from '../../../../platform/instantiation/common/descriptors.js';
import { Registry } from '../../../../platform/registry/common/platform.js';
import { registerIcon } from '../../../../platform/theme/common/iconRegistry.js';
import { ViewPaneContainer } from '../../../browser/parts/views/viewPaneContainer.js';
import {
	Extensions as ViewContainerExtensions,
	IViewContainersRegistry,
	IViewDescriptor,
	IViewsRegistry,
	ViewContainerLocation,
} from '../../../common/views.js';
import { IViewsService } from '../../../services/views/common/viewsService.js';
import { AntigravityChatViewPane } from './antigravityChatView.js';

const CONTAINER_ID = 'workbench.view.antigravityChatContainer';
const VIEW_ID = AntigravityChatViewPane.ID;

const antigravityIcon = registerIcon(
	'antigravity-chat-view-icon',
	Codicon.sparkle,
	localize('antigravityChatViewIcon', "View icon of the Antigravity Chat view."),
);

const viewContainersRegistry = Registry.as<IViewContainersRegistry>(ViewContainerExtensions.ViewContainersRegistry);
const viewsRegistry = Registry.as<IViewsRegistry>(ViewContainerExtensions.ViewsRegistry);

const container = viewContainersRegistry.registerViewContainer(
	{
		id: CONTAINER_ID,
		title: localize2('antigravityChatContainer', "Antigravity Chat"),
		icon: antigravityIcon,
		ctorDescriptor: new SyncDescriptor(ViewPaneContainer, [CONTAINER_ID, { mergeViewWithContainerWhenSingleView: true }]),
		storageId: CONTAINER_ID,
		order: 1,
	},
	ViewContainerLocation.AuxiliaryBar,
);

const viewDescriptor: IViewDescriptor = {
	id: VIEW_ID,
	name: localize2('antigravityChatView', "Antigravity Chat"),
	containerIcon: antigravityIcon,
	ctorDescriptor: new SyncDescriptor(AntigravityChatViewPane),
	canToggleVisibility: true,
	canMoveView: true,
	openCommandActionDescriptor: {
		id: 'antigravityChat.focus',
		title: localize2('antigravityChat.focus', "Focus Antigravity Chat"),
	},
};

viewsRegistry.registerViews([viewDescriptor], container);

class ShowAntigravityChatAction extends Action2 {
	static readonly ID = 'antigravity.showChat';
	constructor() {
		super({
			id: ShowAntigravityChatAction.ID,
			title: localize2('antigravity.showChat', "Show Antigravity Chat"),
			category: localize2('antigravityCategory', "Antigravity"),
			f1: true,
		});
	}

	async run(accessor: ServicesAccessor): Promise<void> {
		const viewsService = accessor.get(IViewsService);
		await viewsService.openView(VIEW_ID, true);
	}
}

registerAction2(ShowAntigravityChatAction);
