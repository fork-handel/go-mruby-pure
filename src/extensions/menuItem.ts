import {menuContext} from '@/extensions/menuContext';
import {isEnabled as isEnabledIn, menuArgs as menuArgsIn} from '@plaatfm/extension-system/menuItem';
import type {MenuSelection} from '@plaatfm/extension-system/menuItem';
import type {MenuItemExtension} from '@plaatfm/extension-system/extension-types';

/** Whether the entry is offered for this selection: its `isEnabled` rule against the selection's context. */
export const isEnabled = (item: MenuItemExtension, ctx: MenuSelection) => isEnabledIn(item, menuContext(ctx));

/** The entry's `args` with every `{path}` filled in from the selection's context. */
export const menuArgs = (item: MenuItemExtension, ctx: MenuSelection) => menuArgsIn(item, menuContext(ctx));
