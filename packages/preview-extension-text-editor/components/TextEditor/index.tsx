import {forwardRef, useEffect, useState} from 'react';

import {extensionBus} from "@plaatfm/extension-system/bus";
import useDidMount from '@/hooks/useDidMount';

import TextEditor from '@plaatfm/preview-extension-text-editor/components/TextEditor/text_editor';
import type {
    TextEditorHandle,
    TextEditorProps,
} from '@plaatfm/preview-extension-text-editor/components/TextEditor/text_editor';

type Props = Omit<TextEditorProps, 'me' | 'innerRef'>;

/**
 * Wiring only: the current user arrives over the bus (`user.changed`,
 * bridged host-side from the users query) instead of a database
 * observable imported from the app, and `user.me` refreshes it.
 */
const Connected = forwardRef<TextEditorHandle, Props>(function ConnectedTextEditor(props, ref) {
    const [me, setMe] = useState<{displayName?: string} | undefined>(undefined);
    useEffect(() => extensionBus.subscribe("user.changed", setMe), []);
    useDidMount(() => {
        void extensionBus.call("user.me", undefined);
    });
    return <TextEditor {...props} me={me} innerRef={ref}/>;
});

export type {TextEditorHandle};
export default Connected;
