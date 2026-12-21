import {useEffect, useRef, useState} from 'react';
import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import SpaceImageModal from '@/components/logged_in/spaces/SpaceImageModal';
import AdwSpinner from '@plaatfm/ui/AdwSpinner';
import GtkBox from '@plaatfm/ui/GtkBox';
import {errorMessage} from '@/api/error';
import {useExtensionBus} from '@plaatfm/extension-system/bus';
import {useSubmit} from '@/hooks/use_submit';
import {observeSpaces} from '@/queries/servers/drive';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {showErrorMessage, showMessage} from '@/store/messages_store';
import {navigateBack} from '@/utils/navigation';

import type {Database} from '@nozbe/watermelondb';
import type {Space} from '@/api/domain';

type Props = {
    driveId: string;
    mode: string;
    sourceDriveId: string;
    sourcePath: string;
    resourceName: string;
    mime: string;
    drives: Space[];
};

function SpaceImageInner({driveId, mode, sourceDriveId, sourcePath, resourceName, mime, drives}: Props) {
    const drive = drives.find((d) => d.id === driveId);
    const [file, setFile] = useState<File | null>(null);
    const {request} = useExtensionBus();
    const submit = useSubmit();
    const startedRef = useRef(false);

    useEffect(() => {
        if (startedRef.current) return;
        if (mode === 'upload') {
            startedRef.current = true;
            const input = document.createElement('input');
            input.type = 'file';
            input.accept = 'image/jpeg, image/png';
            input.onchange = () => {
                const picked = input.files?.[0];
                if (picked) setFile(picked);
                else void navigateBack();
            };
            input.oncancel = () => void navigateBack();
            input.click();
            return;
        }
        if (!sourcePath) return;
        startedRef.current = true;
        void (async () => {
            try {
                const fetched = (await request('file.fetch-image', [
                    sourceDriveId || driveId,
                    sourcePath,
                    resourceName || 'image',
                    mime || 'image/png',
                ])) as {file?: File; error?: unknown};
                if (!fetched.file) throw fetched.error;
                setFile(fetched.file);
            } catch (e) {
                showErrorMessage({title: 'Failed to set space image', desc: errorMessage(e)});
                void navigateBack();
            }
        })();
    }, [mode, driveId, sourceDriveId, sourcePath, resourceName, mime, request]);

    if (!drive || !file) {
        return (
            <GtkBox className='flex-1 items-center justify-center'>
                <AdwSpinner />
            </GtkBox>
        );
    }

    const close = () => void navigateBack();
    return (
        <SpaceImageModal
            file={file}
            spaceName={drive.name}
            onCancel={close}
            onConfirm={async (selected: File) => {
                await submit(
                    [['space.set-image', [driveId, selected, selected.type, selected.name]]],
                    'Failed to set space image',
                    'Space image was set successfully',
                );
            }}
        />
    );
}

const enhance = withObservables([], ({database}: {database: Database}) => ({
    drives: observeSpaces(database),
}));

const Enhanced = withDatabase(enhance(SpaceImageInner));

export default function SpaceImage() {
    const {driveId, mode, sourceDriveId, sourcePath, resourceName, mime} = usePropsFromParams<{
        driveId: string;
        mode: string;
        sourceDriveId?: string;
        sourcePath?: string;
        resourceName?: string;
        mime?: string;
    }>();
    return (
        <Enhanced
            driveId={driveId}
            mode={mode ?? 'upload'}
            sourceDriveId={sourceDriveId ?? ''}
            sourcePath={sourcePath ?? ''}
            resourceName={resourceName ?? ''}
            mime={mime ?? ''}
        />
    );
}
