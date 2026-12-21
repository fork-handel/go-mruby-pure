import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import { extensionBus } from "@plaatfm/extension-system/bus";
import GtkLabel from "@plaatfm/ui/GtkLabel";
import {useLocalSearchParams} from 'expo-router';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import type {Space} from '@/api/domain';
import type {Resource} from '@/api/rest/webdav';
import AppWrapper from '@/components/logged_in/shell/AppWrapper';
import ViewerDetails from '@/components/logged_in/shell/ViewerDetails';
import type ResourceModel from '@/database/models/server/resource';
import RemotionEditor, {type RemotionEditorHandle} from '@plaatfm/preview-extension-remotion/components/RemotionEditor';
import {formatSize} from '@/components/logged_in/files/ResourceSize';
import useDidMount from '@/hooks/useDidMount';
import {Screens} from '@/constants';
import {resolveDriveAlias} from '@/utils/drive_alias';
import {resourceModelToResource} from '@/utils/resources';

import type {Database} from '@nozbe/watermelondb';
import type { PreviewViewProps } from "@plaatfm/extension-system";

export default function RemotionView({driveId, driveAlias, path, resource, onClose: shellClose, setChrome}: PreviewViewProps) {
    const [content, setContent] = useState<string | undefined>();
    const [contentLoading, setContentLoading] = useState(false);
    const [contentError, setContentError] = useState<unknown>();

    const self = resource;

    const loadContent = useCallback(async () => {
        if (!self) {
            return;
        }
        setContentLoading(true);
        setContentError(undefined);
        try {
            const res = await extensionBus.call("file.readText", {driveId, path});
            if (!res.ok) throw new Error(res.error.message);
            setContent(res.value ?? '');
        } catch (e) {
            setContentError(e);
        } finally {
            setContentLoading(false);
        }
    }, [driveId, path, self?.id ]);

    useEffect(() => {
        if (self) {
            void loadContent();
        }
    }, [loadContent, self?.id]);

    const failure = contentError;
    const loadingError = failure ? {message: (failure as Error).message} : null;

    const isReadOnly = self ? !self.permissions.includes('W') : true;
    const editorRef = useRef<RemotionEditorHandle>(null);
    const [dirty, setDirty] = useState(false);

    async function onSave(next: string) {
        const res = await extensionBus.call("file.writeText", {driveId, path: path, content: next, mime: self?.mime ?? 'application/json', etag: self?.etag});
        if (!res.ok) throw new Error(res.error.message);
        await extensionBus.call("file.refresh", {driveId, path});
        await loadContent();
    }

    function close() {
        shellClose();
    }

    async function requestClose() {
        if (!dirty) {
            close();
            return;
        }
        const choiceRes = await extensionBus.call("dialog.open", {screen: Screens.UNSAVED_CHANGES});
        const choice = choiceRes.ok ? choiceRes.value : undefined;
        if (choice === 'save') {
            await editorRef.current?.save();
            close();
        } else if (choice === 'discard') {
            close();
        }
    }


    useEffect(() => {
        setChrome({ onCloseRequest: requestClose });
    }, [dirty]);

    if (loadingError) {
        return <GtkLabel>{loadingError.message}</GtkLabel>;
    }

    return (
        <>
            {self && content !== undefined ? (
                <RemotionEditor
                    ref={editorRef}
                    initialContent={content}
                    isReadOnly={isReadOnly}
                    onSave={onSave}
                    onDirtyChange={setDirty}
                />
            ) : null}
        </>
    );
}
