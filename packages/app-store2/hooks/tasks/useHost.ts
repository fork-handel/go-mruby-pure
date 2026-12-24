import {useEffect, useRef} from 'react';

/**
 * The app's end of the host channel (Collabora's PostMessage contract, JSON {MessageId, SendTime, Values}): says the
 * frame is ready, tells the host which sidebar entry is current, and hands back what the host's controls say
 * (ACTIVATE for a pressed entry, SET_VIEW for a deep link). The entries themselves are declared in public/config.json.
 */
export function useHost(
    origin: string,
    handlers: {
        onActivate: (id: string) => void;
        onView: (view: string) => void;
    },
) {
    const latest = useRef(handlers);
    latest.current = handlers;

    useEffect(() => {
        const onMessage = (event: MessageEvent) => {
            if (event.source !== window.parent) return;
            let wire: {MessageId?: string; Values?: Record<string, any>};
            try {
                wire = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
            } catch {
                return;
            }
            if (wire?.MessageId === 'DEFINE_THEME') applyTheme(wire.Values?.data);
            if (wire?.MessageId === 'ACTIVATE' && typeof wire.Values?.id === 'string')
                latest.current.onActivate(wire.Values.id);
            if (wire?.MessageId === 'SET_VIEW') {
                const view = wire.Values && 'data' in wire.Values ? wire.Values.data : undefined;
                if (typeof view === 'string') latest.current.onView(view);
            }
        };
        window.addEventListener('message', onMessage);
        post(origin, 'App_LoadingStatus', {Status: 'Frame_Ready'});
        return () => window.removeEventListener('message', onMessage);
    }, [origin]);

    return {
        /** Which entry of the host's sidebar is current: the host cannot work it out, since its url never moves. */
        setActive: (view: string) => post(origin, 'SET_STATE', {key: 'tasks.activeNav', value: view}),
    };
}

/** The host's own stylesheet, so the app is drawn with the host's tokens (dialog, window, ...), as the old app did. */
function applyTheme(css: unknown) {
    if (typeof css !== 'string' || !css) return;
    const style = document.getElementById('plaat-theme') ?? document.createElement('style');
    style.id = 'plaat-theme';
    style.textContent = css;
    if (!style.parentNode) document.head.append(style);
}

function post(origin: string, id: string, values: Record<string, unknown>) {
    window.parent.postMessage(JSON.stringify({MessageId: id, SendTime: Date.now(), Values: values}), origin);
}
