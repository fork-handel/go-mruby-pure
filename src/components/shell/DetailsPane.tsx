import {useEffect, useRef, type ReactNode} from 'react';
import {APP_RUNTIME_DETAILS} from '@plaatfm/extension-system/extension-points';
import {registerExtension} from '@plaatfm/extension-system/extension-types';
import {useDetailsPaneSidebar} from '@/hooks/details_pane';
import {setSideBarForceOpen} from '@plaatfm/core/store/side_bar_store';
import {clearDetailsPaneSidebar, setDetailsPaneSidebar} from '@plaatfm/core/store/details_pane_store';
import {logDebug} from '@plaatfm/core/utils/log';

/**
 * Which screen's pane is in the window. One details pane exists at a time, so
 * every screen registers under the same id and the newest wins -- but then a
 * cleanup that runs after the next screen has registered would take the new
 * pane down with the old one, which is what this guards.
 */
let current: symbol | null = null;

function DetailsPaneSidebar() {
    const sidebar = useDetailsPaneSidebar();
    logDebug('DetailsPaneSidebar: rendering', Boolean(sidebar));
    return <>{sidebar}</>;
}

/**
 * Hands the screen's details pane to the window.
 *
 * The pane is a column of the window's split view, flush with the content and
 * carrying its own header bar -- not something stacked under the content's
 * one. So it cannot be rendered where it is declared: the screen registers it
 * and the layout places it, the same way `app.runtime.sidebar` works for the
 * navigation pane. This renders its children and nothing else.
 */
export default function DetailsPane({
    sidebar,
    children,
    open,
}: {
    sidebar: ReactNode;
    children: ReactNode;
    /** Leave unset to follow the sideBar store, which is what the toggle drives. */
    open?: boolean;
}) {
    const ownerRef = useRef<symbol>(undefined);
    if (!ownerRef.current) ownerRef.current = Symbol('details');
    const owner = ownerRef.current;
    const hasSidebar = Boolean(sidebar);

    useEffect(() => {
        setSideBarForceOpen(open ?? null);
        return () => {
            setSideBarForceOpen(null);
        };
    }, [open]);

    useEffect(() => {
        setDetailsPaneSidebar(owner, sidebar);
    }, [owner, sidebar]);

    useEffect(() => () => clearDetailsPaneSidebar(owner), [owner]);

    useEffect(() => {
        if (!hasSidebar) return;
        current = owner;
        const dispose = registerExtension({
            id: 'app.runtime.details-pane',
            type: 'customComponent',
            extensionPointIds: [APP_RUNTIME_DETAILS],
            render: () => <DetailsPaneSidebar />,
        });
        return () => {
            if (current !== owner) return;
            current = null;
            dispose();
        };
    }, [owner, hasSidebar]);

    return <>{children}</>;
}
