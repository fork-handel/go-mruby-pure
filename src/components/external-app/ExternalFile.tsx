import {useServerUrl} from '@plaatfm/core/context/server';
import {openExternalPreview, type ViewMode} from '@plaatfm/core/commands/remote/external-app';
import ExternalApp from '@/components/external-app/ExternalApp';
import {can, Permission} from '@/utils/resource_permissions';

import type {Resource} from '@plaatfm/core/client/rest/webdav';
import type {PreviewMode, PreviewViewProps} from '@plaatfm/extension-system';

type Props = Pick<PreviewViewProps, 'claim' | 'resource'> & {mode: PreviewMode};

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
export default function ExternalFile({claim, resource, mode}: Props) {
    const serverUrl = useServerUrl();
    const provider = claim?.name ?? 'Office';
    const viewMode = viewModeFor(mode, resource);
    return (
        <ExternalApp
            // A different file or token kind is a different session: remount rather than re-open in place.
            key={`${resource.id}:${viewMode}`}
            appId={claim?.app ?? provider}
            name={provider}
            open={() => openExternalPreview(serverUrl, provider, resource.id, viewMode)}
        />
    );
}
