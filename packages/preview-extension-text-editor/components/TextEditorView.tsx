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
import {formatSize} from '@/components/logged_in/files/ResourceSize';
import TextEditorComponent, {type TextEditorHandle} from '@plaatfm/preview-extension-text-editor/components/TextEditor';
import useDidMount from '@/hooks/useDidMount';
import {Screens} from '@/constants';
import {resolveDriveAlias} from '@/utils/drive_alias';
import {resourceModelToResource} from '@/utils/resources';

import type {Database} from '@nozbe/watermelondb';
import type { PreviewViewProps } from "@plaatfm/extension-system";

export default function TextEditorView({driveId, driveAlias, path, resource, onClose: shellClose, setChrome}: PreviewViewProps) {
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
    const editorRef = useRef<TextEditorHandle>(null);
    const [dirty, setDirty] = useState(false);

    async function onSave(next: string) {
        const res = await extensionBus.call("file.writeText", {driveId, path: path, content: next, mime: self?.mime ?? 'text/plain', etag: self?.etag});
        if (!res.ok) throw new Error(res.error.message);
        // Re-fetch the resource so the DB (and etag) reflects the save.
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

    async function saveAs() {
        if (!self) {
            return;
        }
        const pickRes = await extensionBus.call("picker.saveAs", {driveId, path: path.replace(/\/[^/]*$/, '') || '/', defaultName: self.name});
        const picked = pickRes.ok ? pickRes.value : undefined;
        if (!picked) {
            return;
        }
        const targetPath = `${picked.path}/${picked.fileName}`.replace(/\/+/g, '/');
        const res = await extensionBus.call("file.writeText", {driveId, path: targetPath, content: editorRef.current?.getContent() ?? '', mime: self.mime ?? 'text/plain', overwrite: true});
        if (!res.ok) throw new Error(res.error.message);
        if (driveAlias) {
            void extensionBus.call("navigate.preview", {driveAlias, path: targetPath});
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
