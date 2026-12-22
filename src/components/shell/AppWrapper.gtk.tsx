import {useCallback, useEffect, useRef} from 'react';
import type {ReactNode} from 'react';
import type {Resource} from '@plaatfm/core/client/rest/webdav';
import type {AppTopBarAction} from '@plaatfm/core/types/components/app_top_bar';
import DetailsPane from '@/components/shell/DetailsPane';
import LoadingScreen from '@/components/LoadingScreen';
import ErrorScreen from '@/components/ErrorScreen';
import {setViewing} from '@plaatfm/core/store/route_store';
import {closeAppView} from '@plaatfm/core/utils/navigation';

/** `icon` is the Lucide name the web uses; the shell maps it to a GTK one. */
type MenuItem = {id: string; label: string; icon?: string; checked?: boolean};

type AppViewModel = {
    /** A file is open, so the bar is the viewer's rather than the app's. */
    open: boolean;
    /** AdwWindowTitle's two lines: the open file, then e.g. its size. */
    title: string;
    subtitle: string;
    /** The file's own actions, in the header's end slot. */
    actions: MenuItem[];
    /** Behind the ellipsis, after the actions. */
    menu: MenuItem[];
};

function post(model: AppViewModel) {
    (
        globalThis as {webkit?: {messageHandlers?: Record<string, {postMessage(m: string): void}>}}
    ).webkit?.messageHandlers?.plaatAppView?.postMessage(JSON.stringify(model));
}

/**
 * The viewer for the GTK shell. Every viewer and editor comes through here, so
 * this is the one place that tells the shell a file is open -- and the shell
 * draws the header natively, so the contributions the web build registers at
 * `app.runtime.header.center` and `.right` are published as data instead.
 *
 * The content is still the WebView's: only the chrome crosses the bridge. The
 * same bridge App#bridge already uses (linux/lib/plaat_fm/app.rb).
 */
export default function AppWrapper({
    isLoading,
    loadingError,
    resource,
    subtitle,
    details,
    children,
    onClose,
    closeHref,
    mainActions,
    menuActions,
}: {
    isLoading: boolean;
    loadingError?: {message: string} | null;
    resource?: Resource | null;
    /** AdwWindowTitle's second line, e.g. "4032 × 3024 · 2.8 MB". */
    subtitle?: string;
    details?: ReactNode;
    children: ReactNode;
    onClose?: () => void;
    closeHref?: string;
    /** Rendered by the web build; the shell has no widget to put it in. */
    tools?: ReactNode;
    mainActions?: AppTopBarAction[];
    menuActions?: AppTopBarAction[];
}) {
    const showTopBar = !isLoading && !loadingError;

    // The editors pass `onClose` and no href, because closing has to go through
    // their unsaved-changes guard; the viewers pass an href. The back button
    // gets the same close either way.
    const close = useCallback(() => closeAppView(onClose, closeHref), [onClose, closeHref]);
    useEffect(() => setViewing(close), [close]);

    const item = (prefix: string) => (action: AppTopBarAction) => ({
        id: `${prefix}:${action.id}`,
        label: action.label,
        icon: action.icon,
    });

    const model: AppViewModel = {
        open: showTopBar && !!resource,
        title: resource?.name ?? '',
        subtitle: subtitle ?? '',
        actions: (mainActions ?? []).map(item('action')),
        menu: (menuActions ?? []).map(item('menu')),
    };

    // Serialised so the effect only fires when the bar actually changes.
    const wire = JSON.stringify(model);
    useEffect(() => post(JSON.parse(wire) as AppViewModel), [wire]);

    // The shell sends back the id it was given; the press belongs to whichever
    // action carried it, and closing is the header's back button.
    const handlers = useRef<{main: AppTopBarAction[]; menu: AppTopBarAction[]; close: () => void}>({
        main: [],
        menu: [],
        close,
    });
    handlers.current = {main: mainActions ?? [], menu: menuActions ?? [], close};

    useEffect(() => {
        const invoke = (id: string) => {
            if (id === 'view:close') return handlers.current.close();

            const [kind, rest] = [id.slice(0, id.indexOf(':')), id.slice(id.indexOf(':') + 1)];
            const from = kind === 'menu' ? handlers.current.menu : handlers.current.main;
            from.find((action) => action.id === rest)?.onPress();
        };

        (globalThis as {__plaatAppView?: {invoke(id: string): void}}).__plaatAppView = {invoke};
        return () => {
            delete (globalThis as {__plaatAppView?: unknown}).__plaatAppView;
        };
    }, []);

    // Closed on unmount, or the previous file's bar sits in the next screen.
    useEffect(() => () => post({open: false, title: '', subtitle: '', actions: [], menu: []}), []);

    if (isLoading) return <LoadingScreen />;
    if (loadingError) return <ErrorScreen error={loadingError} />;

    return <DetailsPane sidebar={details}>{children}</DetailsPane>;
}
