import {isEnabled, menuArgs} from '@plaatfm/extension-system/menuItem';
import {useExtensionPoint, APP_ADMIN_SETTINGS_SPACES_CREATE} from '@plaatfm/extension-system/extension-points';
import {useExtensionBus} from '@plaatfm/extension-system/bus';
import type {ActionContext} from '@/actions';
import NewButton from '@/components/logged_in/admin-settings/primary-action/NewButton';
import {confirm, prompt} from '@/store/dialogs_store';
import {useServerUrl} from '@/context/server';
import {navigateToPath} from '@/utils/navigation';

/**
 * Spaces.vue's create row. Unlike Users and Groups this was already a point --
 * the space catalogue contributes to `app.admin-settings.spaces.create` -- so
 * this renders whatever is registered there rather than owning a modal.
 */
export default function NewSpaceButton() {
    const {menuItem: actions} = useExtensionPoint(APP_ADMIN_SETTINGS_SPACES_CREATE);
    const {request} = useExtensionBus();

    const ctx: ActionContext = {
        serverUrl: useServerUrl(),
        driveId: '',
        path: '/',
        resources: [],
        navigate: navigateToPath,
        prompt,
        confirm,
    };

    return (
        <>
            {actions
                .filter((item) => isEnabled(item, ctx))
                .sort((a, b) => (a.priority ?? 100) - (b.priority ?? 100))
                .map((action) => (
                    <NewButton
                        key={action.id}
                        label={action.label}
                        onPress={() => void request(action.action, menuArgs(action, ctx))}
                    />
                ))}
        </>
    );
}
