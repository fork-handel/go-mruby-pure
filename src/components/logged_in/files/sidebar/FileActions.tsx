import {useExtensionPoint, APP_FILES_SIDEBAR_ACTIONS} from '@plaatfm/extension-system/extension-points';
import {Image as UniwindImage} from 'expo-image';
import AdwActionRow from '@plaatfm/ui/AdwActionRow';
import AdwPreferencesGroup from '@plaatfm/ui/AdwPreferencesGroup';
import GtkImage from '@plaatfm/ui/GtkImage';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import {availableActions, type ActionContext, type FileAction} from '@/actions';
import {openWithActions} from '@/actions/files';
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
    actions: catalogue,
}: {
    ctx: ActionContext;
    /** FileActions.vue's `useIsAppActive`. */
    isAppActive?: boolean;
    /** Explicit catalogue overriding the sidebar-actions extension point
     * (the projects view passes SPACE_ACTIONS: a space's actions are not
     * file actions and are not registered at the sidebar point). */
    actions?: FileAction[];
}) {
    const {action} = useExtensionPoint(APP_FILES_SIDEBAR_ACTIONS);
    const actions = availableActions(ctx, [...(isAppActive ? [] : openWithActions()), ...(catalogue ?? action)]);

    return (
        <AdwPreferencesGroup>
            {actions.map((action) => {
                const unavailable = action.disabledTooltip?.(ctx);

                return (
                    <AdwActionRow
                        key={action.id}
                        title={action.label}
                        destructive={action.destructive}
                        onPress={unavailable ? undefined : () => action.run(ctx)}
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
