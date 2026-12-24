import {useEffect, useRef} from 'react';
import GtkBox from '@plaatfm/ui/GtkBox';
import {pairFrame, type FramePairing} from '@/lib/external-app/pair_frame.web';
import type {ExternalAppFrameProps} from '@/components/external-app/form';

/**
 * An external app in an iframe, loaded by posting its token form into the
 * frame, which is why the frame is built by hand. Built from the session it was first opened with,
 * so a re-open hands the fresh token to the running app instead of reloading it.
 */
let frameCount = 0;

const DEFAULT_FEATURES = ['clipboard-read', 'clipboard-write', 'fullscreen', 'cross-origin-isolated'];

export default function ExternalAppFrame({
    appId,
    name,
    url,
    formParameters,
    accessToken,
    expiresAt,
    view,
    allow,
}: ExternalAppFrameProps) {
    const hostRef = useRef<HTMLElement | null>(null);
    const pairing = useRef<FramePairing | null>(null);
    // Not in the dependency list: a re-open must not rebuild the frame.
    const openedWith = useRef({url, formParameters});

    useEffect(() => {
        const host = hostRef.current;
        if (!host) return;
        const opened = openedWith.current;
        const appOrigin = new URL(opened.url).origin;

        const frameName = `external-app-${++frameCount}`;
        const frame = document.createElement('iframe');
        frame.name = frameName;
        frame.title = name;
        // The frame has no src: a form POST navigates it to the app. Bare feature
        // names default to the src origin (about:blank here), so name the app origin.
        frame.allow = allow ?? DEFAULT_FEATURES.map((feature) => `${feature} ${appOrigin}`).join('; ');
        frame.style.width = '100%';
        frame.style.height = '100%';
        frame.style.border = '0';
        // Until the app's own document paints, the frame is white. The surface
        // colour here is what it shows instead, and it follows the theme.
        frame.style.backgroundColor = 'var(--color-background)';
        host.appendChild(frame);

        pairing.current = pairFrame(frame, appOrigin, appId);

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
