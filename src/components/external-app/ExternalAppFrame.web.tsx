import {useEffect, useRef} from 'react';
import GtkBox from '@plaatfm/ui/GtkBox';
import {pairFrame, type FramePairing} from '@/lib/external-app/pair_frame';
import {dropContributions} from '@/components/external-app/externalContributions';
import type {ExternalAppFrameProps} from '@/components/external-app/form';

/**
 * An external app in an iframe, loaded by posting its token form into the
 * frame, which is why the frame is built by hand. Built from the session it was first opened with,
 * so a re-open hands the fresh token to the running app instead of reloading it.
 */
let frameCount = 0;

const DEFAULT_ALLOW = 'clipboard-read; clipboard-write; fullscreen';

export default function ExternalAppFrame({
    appId,
    name,
    url,
    formParameters,
    accessToken,
    expiresAt,
    view,
    allow = DEFAULT_ALLOW,
}: ExternalAppFrameProps) {
    const hostRef = useRef<HTMLElement | null>(null);
    const pairing = useRef<FramePairing | null>(null);
    // Not in the dependency list: a re-open must not rebuild the frame.
    const openedWith = useRef({url, formParameters});

    useEffect(() => {
        const host = hostRef.current;
        if (!host) return;
        const opened = openedWith.current;

        const frameName = `external-app-${++frameCount}`;
        const frame = document.createElement('iframe');
        frame.name = frameName;
        frame.title = name;
        frame.allow = allow;
        frame.style.width = '100%';
        frame.style.height = '100%';
        frame.style.border = '0';
        // Until the app's own document paints, the frame is white. The surface
        // colour here is what it shows instead, and it follows the theme.
        frame.style.backgroundColor = 'var(--color-background)';
        host.appendChild(frame);

        pairing.current = pairFrame(frame, new URL(opened.url).origin, appId);

        // The frame has to exist and be named before the form targets it.
        const form = document.createElement('form');
        form.method = 'post';
        form.action = opened.url;
        form.target = frameName;
        form.style.display = 'none';
        for (const [key, value] of Object.entries(opened.formParameters)) {
            const input = document.createElement('input');
            input.type = 'hidden';
            input.name = key;
            input.value = String(value);
            form.appendChild(input);
        }
        document.body.appendChild(form);
        form.submit();

        return () => {
            pairing.current?.dispose();
            pairing.current = null;
            dropContributions(appId);
            form.remove();
            frame.remove();
        };
    }, [name, allow, appId]);

    // A contributed sidebar entry is a route, so the press lands here as a view
    // change rather than going straight from the sidebar to the app.
    useEffect(() => {
        if (view) pairing.current?.setView(view);
    }, [view]);

    useEffect(() => {
        pairing.current?.setToken({accessToken, expiresAt});
    }, [accessToken, expiresAt]);

    return <GtkBox ref={hostRef as never} className='size-full' />;
}
