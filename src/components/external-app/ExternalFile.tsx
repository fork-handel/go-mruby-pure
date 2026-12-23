import {useEffect, useRef, useState} from 'react';
import {openDialogRoute} from '@plaatfm/core/utils/dialogs_store';
import {APP_HEADER_START} from '@plaatfm/extension-system/extension-points';
import {registerExtension} from '@plaatfm/extension-system/extension-types';
import GtkButton from '@plaatfm/ui/GtkButton';
import GtkImage from '@plaatfm/ui/GtkImage';
import {emitTo, subscribe} from '@/lib/external-app/channel';
import {useServerUrl} from '@plaatfm/core/context/server';
import {openExternalPreview, type ViewMode} from '@plaatfm/core/commands/remote/external-app';
import ExternalApp from '@/components/external-app/ExternalApp';
import {can, Permission} from '@/utils/resource_permissions';

import type {Resource} from '@plaatfm/core/client/rest/webdav';
import type {PreviewMode, PreviewViewProps} from '@plaatfm/extension-system';

type Props = Pick<PreviewViewProps, 'claim' | 'resource' | 'onClose' | 'setChrome'> & {mode: PreviewMode};

/**
 * The token OpenCloud should issue, as web's App.vue picks it: `view` (secure view) when the file
 * cannot be downloaded, `write` only in the editor and only where the file is writable, otherwise `read`.
 */
export function viewModeFor(mode: PreviewMode, resource: Resource): ViewMode {
    if (resource.permissions.includes('X')) return 'view';
    if (mode === 'write' && can(resource, Permission.FileUpdateable)) return 'write';
    return 'read';
}

/**
 * A file claimed by a server-run editor/viewer (Collabora, the WOPI store apps, ...): launched by
 * provider name against the file id, with a read token in the preview and a write token in the editor.
 */
/** The header's contributions belong to the open file, as AppWrapper's do. */
const VIEWING = {context: 'app.navigation.viewing', isTrue: true} as const;

export default function ExternalFile({claim, resource, mode, onClose, setChrome}: Props) {
    const serverUrl = useServerUrl();
    const provider = claim?.name ?? 'Office';
    const viewMode = viewModeFor(mode, resource);
    const appId = claim?.app ?? provider;

    // Back asks about saving while the app reports unsaved changes (Doc_ModifiedStatus); Yes is Action_Save, and
    // the app's Action_Save_Resp says it is done.
    const dirty = useRef(false);
    const [modified, setModified] = useState(false);
    useEffect(() => {
        if (viewMode !== 'write') return;
        const requestClose = async () => {
            if (!dirty.current) return onClose?.();
            const choice = await openDialogRoute<string>('files/unsaved-changes');
            if (choice === 'save') {
                await new Promise<void>((done) => {
                    const stop = subscribe((id, message) => {
                        if (id === appId && message.event === 'Action_Save_Resp') {
                            stop();
                            done();
                        }
                    });
                    setTimeout(() => {
                        stop();
                        done();
                    }, 10_000);
                    emitTo(appId, 'Action_Save', {DontSaveIfUnmodified: false, Notify: true});
                });
                onClose?.();
            } else if (choice === 'discard') onClose?.();
        };
        const stop = subscribe((id, message) => {
            if (id !== appId || message.event !== 'Doc_ModifiedStatus') return;
            dirty.current = !!(message.data as {Modified?: boolean} | undefined)?.Modified;
            setModified(dirty.current);
            setChrome?.(dirty.current ? {onCloseRequest: requestClose} : {});
        });
        return () => {
            stop();
            setChrome?.({});
        };
    }, [appId, viewMode, onClose, setChrome]);

    // Save, next to the back button: Collabora's Action_Save, sent to the app in the frame.
    useEffect(() => {
        if (viewMode !== 'write') return;
        const save = () => emitTo(appId, 'Action_Save', {DontSaveIfUnmodified: false, Notify: true});
        return registerExtension({
            id: 'app.external.save',
            type: 'customComponent',
            extensionPointIds: [APP_HEADER_START],
            isVisible: VIEWING,
            render: () => (
                <GtkButton
                    accessibilityRole='button'
                    accessibilityLabel='Save'
                    disabled={!modified}
                    onPress={save}
                    className='h-[34px] w-[34px] items-center justify-center'
                >
                    <GtkImage name='save' size={17} />
                </GtkButton>
            ),
        });
    }, [appId, viewMode, modified]);

    return (
        <ExternalApp
            // A different file or token kind is a different session: remount rather than re-open in place.
            key={`${resource.id}:${viewMode}`}
            appId={appId}
            name={provider}
            open={() => openExternalPreview(serverUrl, provider, resource.id, viewMode)}
        />
    );
}
