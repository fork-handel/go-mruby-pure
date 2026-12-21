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

import type {Space} from '@/api/domain';
import type {Resource} from '@/api/rest/webdav';
import AppWrapper from '@/components/logged_in/shell/AppWrapper';
import ViewerDetails from '@/components/logged_in/shell/ViewerDetails';
import type ResourceModel from '@/database/models/server/resource';
import ExcalidrawEditor from '@plaatfm/preview-extension-excalidraw/components/ExcalidrawEditor';
import {formatSize} from '@/components/logged_in/files/ResourceSize';
import useDidMount from '@/hooks/useDidMount';
import {Screens} from '@/constants';
import {resolveDriveAlias} from '@/utils/drive_alias';
import {resourceModelToResource} from '@/utils/resources';

import type {Database} from '@nozbe/watermelondb';
import type { PreviewViewProps } from "@plaatfm/extension-system";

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
            const res = await request("file.readText", {driveId, path});
            setContent(res ?? '');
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
        const res = await request("file.writeText", {driveId, path: path, content: json, mime: self?.mime ?? 'application/json', etag: self?.etag});
        setDirty(false);
        await request("file.refresh", {driveId, path});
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
        const choiceRes = await request("dialog.open", {screen: Screens.UNSAVED_CHANGES});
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
