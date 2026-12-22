import {isEnabled, menuArgs} from '@/extensions/menuItem';
import {APP_FILES_SIDEBAR_ACTIONS, type PointIdOf} from '@plaatfm/extension-system/extension-points';
import {useExtensionPoint} from '@/extensions/points';
import {Image as UniwindImage} from 'expo-image';
import AdwActionRow from '@plaatfm/ui/AdwActionRow';
import AdwPreferencesGroup from '@plaatfm/ui/AdwPreferencesGroup';
import GtkImage from '@plaatfm/ui/GtkImage';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import {useExtensionBus} from '@plaatfm/extension-system/bus';
import type {MenuItemExtension} from '@plaatfm/extension-system/extension-types';
import type {MenuSelection} from '@plaatfm/extension-system/menuItem';
import {cn} from '@plaatfm/ui/cn';

/**
 * web-app-files/src/components/SideBar/Actions/FileActions.vue: the actions
 * applicable to the selection -- the open-with ones, then `app.files.sidebar.
 * actions`. Inside an editor the open-with ones are left out, since the file
 * is already open in one.
 */
export default function FileActions({
    ctx,
    isAppActive = false,
    point = APP_FILES_SIDEBAR_ACTIONS,
}: {
    ctx: MenuSelection;
    /** FileActions.vue's `useIsAppActive`. */
    isAppActive?: boolean;
    /** The point to read; defaults to `app.files.sidebar.actions`. */
    point?: PointIdOf<'menuItem'>;
}) {
    const {menuItem} = useExtensionPoint(point);
    const {request} = useExtensionBus();
    const actions = menuItem
        .filter((item) => isEnabled(item, ctx))
        .sort((a, b) => (a.priority ?? 100) - (b.priority ?? 100));

    return (
        <AdwPreferencesGroup>
            {actions.map((action) => {
                const unavailable = action.disabledTooltip;

                return (
                    <AdwActionRow
                        key={action.id}
                        title={action.label}
                        destructive={action.destructive}
                        onPress={unavailable ? undefined : () => request(action.action, menuArgs(action, ctx))}
                        className={cn(unavailable ? '' : undefined)}
                        prefix={
                            action.img ? (
                                <UniwindImage source={action.img} style={{width: 22, height: 22}} />
                            ) : (
                                <GtkImage name={action.icon ?? 'dot'} size={16} className={cn('')} />
                            )
                        }
                        suffix={action.shortcut ? <GtkLabel className={cn('')}>{action.shortcut}</GtkLabel> : null}
                    />
                );
            })}
        </AdwPreferencesGroup>
    );
}
