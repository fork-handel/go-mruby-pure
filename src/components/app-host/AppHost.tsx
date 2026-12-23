import ExternalApp from '@/components/external-app/ExternalApp';
import ExternalFile from '@/components/external-app/ExternalFile';
import {getPreviewHandler} from '@plaatfm/extension-system/previewHandlers';

import type {ComponentProps} from 'react';
import type {PreviewMode, PreviewViewProps} from '@plaatfm/extension-system';

/** A file opened with the app its claim resolved to. */
type FileApp = {
    kind: 'file';
    claim: NonNullable<PreviewViewProps['claim']>;
    mode: PreviewMode;
} & Pick<PreviewViewProps, 'driveId' | 'driveAlias' | 'path' | 'resource' | 'onClose' | 'setChrome'>;

/** A server's regular app, opened by its own command rather than for a file. */
type RegularApp = {kind: 'regular'} & ComponentProps<typeof ExternalApp>;

export type AppHostProps = FileApp | RegularApp;

/**
 * The one place an app is loaded, for `/preview`, `/f` and `/a`: each route only decides what to open and
 * how (a file and a mode, or a regular app), and this mounts it.
 *
 * Dispatch is by the claim the file already resolved to, never by app id: an app that registered an
 * internal component renders it; a claim with none is a server-run app, shown in the external frame.
 */
export default function AppHost(props: AppHostProps) {
    if (props.kind === 'regular') {
        const {kind: _kind, ...app} = props;
        return <ExternalApp {...app} />;
    }

    const {claim, mode, ...file} = props;
    const Handler = claim.app ? getPreviewHandler(claim.app) : undefined;
    return Handler ? (
        <Handler {...file} claim={claim} mode={mode} />
    ) : (
        <ExternalFile
            resource={file.resource}
            claim={claim}
            mode={mode}
            onClose={file.onClose}
            setChrome={file.setChrome}
        />
    );
}
