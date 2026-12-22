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

import ExcalidrawEditor from '@plaatfm/preview-extension-excalidraw/components/ExcalidrawEditor';
import useDidMount from '@plaatfm/ui/useDidMount';

import type {Database} from '@nozbe/watermelondb';
import type { PreviewViewProps } from "@plaatfm/extension-system";
import type {Resource} from '@plaatfm/extension-system/types';
import type {Space} from '@plaatfm/extension-system/types';


export default function ExcalidrawView({driveId, driveAlias, path, resource, onClose: shellClose, setChrome}: PreviewViewProps) {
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
        const res = await request("file.save-content", [driveId, path, json, self?.mime ?? 'application/json', {etag: self?.etag}]);
        if (res.error) {throw res.error;}
        setDirty(false);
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
