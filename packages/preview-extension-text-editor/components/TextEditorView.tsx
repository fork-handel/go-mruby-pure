import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import { useServerUrl } from "@plaatfm/core/context/server";
import { fetchResourcesByPath } from "@plaatfm/core/commands/remote/resource";
import { fetchFileContent, saveFileContent } from "@plaatfm/core/commands/remote/file";
import { pickSaveAs } from "@plaatfm/core/utils/pickers_store";
import { navigateToTextEditor } from "@plaatfm/core/utils/navigation";
import { openDialogRoute } from "@plaatfm/core/utils/dialogs_store";
import GtkLabel from "@plaatfm/ui/GtkLabel";
import {useLocalSearchParams} from 'expo-router';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import TextEditorComponent, {type TextEditorHandle} from '@plaatfm/preview-extension-text-editor/components/TextEditor';
import useDidMount from '@plaatfm/ui/useDidMount';

import type {Database} from '@nozbe/watermelondb';
import type { PreviewViewProps } from "@plaatfm/extension-system";
import type {Resource} from '@plaatfm/extension-system/types';
import type {Space} from '@plaatfm/extension-system/types';


export default function TextEditorView({driveId, driveAlias, path, resource, onClose: shellClose, setChrome}: PreviewViewProps) {
    const serverUrl = useServerUrl();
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
            const {content: next, error} = await fetchFileContent(serverUrl, driveId, path);
            if (error) {throw error;}
            setContent(next ?? '');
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
    const editorRef = useRef<TextEditorHandle>(null);
    const [dirty, setDirty] = useState(false);

    async function onSave(next: string) {
        const {error} = await saveFileContent(serverUrl, driveId, path, next, self?.mime ?? 'text/plain', {etag: self?.etag});
        if (error) {throw error;}
        await fetchResourcesByPath(serverUrl, driveId, path);
        // Re-fetch the resource so the DB (and etag) reflects the save.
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
        const choice = await openDialogRoute<string>("files/unsaved-changes");
        if (choice === 'save') {
            await editorRef.current?.save();
            close();
        } else if (choice === 'discard') {
            close();
        }
    }

    async function saveAs() {
        if (!self) {
            return;
        }
        const picked = await pickSaveAs(driveId, path.replace(/\/[^/]*$/, '') || '/', self.name);
        if (!picked) {
            return;
        }
        const targetPath = `${picked.path}/${picked.fileName}`.replace(/\/+/g, '/');
        const {error} = await saveFileContent(serverUrl, driveId, targetPath, editorRef.current?.getContent() ?? '', self.mime ?? 'text/plain', {overwrite: true});
        if (error) {throw error;}
        if (driveAlias) {
            navigateToTextEditor(driveAlias, targetPath);
        }
    }


    useEffect(() => {
        setChrome({ onCloseRequest: requestClose, mainActions: !isReadOnly && dirty ? [{id: 'save', label: 'Save', icon: 'save', onPress: () => editorRef.current?.save()}] : [], menuActions: !isReadOnly ? [{id: 'save-as', label: 'Save as…', icon: 'file-text', onPress: saveAs}] : [] });
    }, [dirty, isReadOnly]);

    if (loadingError) {
        return <GtkLabel>{loadingError.message}</GtkLabel>;
    }

    return (
        <>
            {self && content !== undefined ? (
                <TextEditorComponent
                    ref={editorRef}
                    initialContent={content}
                    resource={self}
                    driveId={driveId}
                    isReadOnly={isReadOnly}
                    onSave={onSave}
                    onDirtyChange={setDirty}
                />
            ) : null}
        </>
    );
}
