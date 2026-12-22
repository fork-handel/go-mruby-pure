import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import { useServerUrl } from "@plaatfm/core/context/server";
import { fetchResourcesByPath } from "@plaatfm/core/commands/remote/resource";
import { fetchFileContent, saveFileContent } from "@plaatfm/core/commands/remote/file";
import { openDialogRoute } from "@plaatfm/core/utils/dialogs_store";
import GtkLabel from "@plaatfm/ui/GtkLabel";
import {useLocalSearchParams} from 'expo-router';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import ExcalidrawEditor from '@plaatfm/preview-extension-excalidraw/components/ExcalidrawEditor';
import useDidMount from '@plaatfm/ui/useDidMount';

import type {Database} from '@nozbe/watermelondb';
import type { PreviewViewProps } from "@plaatfm/extension-system";
import type {Resource} from '@plaatfm/extension-system/types';
import type {Space} from '@plaatfm/extension-system/types';


export default function ExcalidrawView({driveId, driveAlias, path, resource, onClose: shellClose, setChrome}: PreviewViewProps) {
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
    const [currentContent, setCurrentContent] = useState<string | null>(null);
    const [dirty, setDirty] = useState(false);
    const seeded = useRef(false);

    useEffect(() => {
        if (content === undefined || seeded.current) {
            return;
        }
        seeded.current = true;
        setCurrentContent(content);
    }, [content]);

    async function save(json: string) {
        const {error} = await saveFileContent(serverUrl, driveId, path, json, self?.mime ?? 'application/json', {etag: self?.etag});
        if (error) {throw error;}
        await fetchResourcesByPath(serverUrl, driveId, path);
        setDirty(false);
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
            if (currentContent !== null) {
                await save(currentContent);
            }
            close();
        } else if (choice === 'discard') {
            close();
        }
    }


    useEffect(() => {
        setChrome({ onCloseRequest: requestClose, mainActions: !isReadOnly && dirty && currentContent !== null ? [{id: 'save', label: 'Save', icon: 'save', onPress: () => save(currentContent)}] : [] });
    }, [dirty, isReadOnly, currentContent]);

    if (loadingError) {
        return <GtkLabel>{loadingError.message}</GtkLabel>;
    }

    return (
        <>
            {self && currentContent !== null ? (
                <ExcalidrawEditor
                    resource={self}
                    currentContent={currentContent}
                    isReadOnly={isReadOnly}
                    onUpdateContent={(json) => {
                        setCurrentContent(json);
                        setDirty(true);
                    }}
                />
            ) : null}
        </>
    );
}
