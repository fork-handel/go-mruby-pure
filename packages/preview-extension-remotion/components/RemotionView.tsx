import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import { useExtensionBus } from "@plaatfm/extension-system/bus";
import GtkLabel from "@plaatfm/ui/GtkLabel";
import {useLocalSearchParams} from 'expo-router';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import RemotionEditor, {type RemotionEditorHandle} from '@plaatfm/preview-extension-remotion/components/RemotionEditor';
import useDidMount from '@plaatfm/ui/useDidMount';

import type {Database} from '@nozbe/watermelondb';
import type { PreviewViewProps } from "@plaatfm/extension-system";
import type {Resource} from '@plaatfm/extension-system/types';
import type {Space} from '@plaatfm/extension-system/types';


export default function RemotionView({driveId, driveAlias, path, resource, onClose: shellClose, setChrome}: PreviewViewProps) {
    const { request } = useExtensionBus();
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
            const res = await request("file.fetch-content", [driveId, path]);
            if (res.error) {throw res.error;}
            setContent(res.content ?? '');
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
        const res = await request("file.save-content", [driveId, path, next, self?.mime ?? 'application/json', {etag: self?.etag}]);
        if (res.error) {throw res.error;}
        await request("file.fetch-resources", [driveId, path.replace(/\/[^/]*$/, '') || '/']);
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
        const choiceRes = await request("dialog.open", {screen: "files/unsaved-changes"});
        const choice = choiceRes;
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
