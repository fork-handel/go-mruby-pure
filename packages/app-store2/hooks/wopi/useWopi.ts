import {useEffect, useRef, useState} from 'react';

import {Wopi} from '@/client/wopi/Wopi';
import type {AppHandlers, Store} from '@/types/wopi';

/**
 * One launch of an app: runs the WOPI client over the session for as long as the app is shown, and says where the
 * client is (its status, whether the file is still writable, whether the session ended). The app only says how
 * to read and write its file.
 */
export function useWopi(store: Store, handlers: AppHandlers) {
    const [wopi, setWopi] = useState<Wopi>();
    const [status, setStatus] = useState('');
    const [writable, setWritable] = useState(store.writable);
    const [ended, setEnded] = useState(false);

    // The client is made once per session; it reaches the app's latest handlers through here.
    const latest = useRef(handlers);
    useEffect(() => {
        latest.current = handlers;
    }, [handlers]);

    useEffect(() => {
        const client = new Wopi(store, {
            getContent: () => latest.current.getContent(),
            focus: () => latest.current.focus?.(),
            insertText: (text) => latest.current.insertText?.(text),
            selectedText: () => latest.current.selectedText?.() ?? '',
            setStatus,
            readOnly: () => setWritable(false),
            ended: () => setEnded(true),
        });
        setWopi(client);
        setStatus(client.status);
        return client.start();
    }, [store]);

    return {wopi, status, writable, ended};
}
