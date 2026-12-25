import {APP_RUNTIME_HEADER_CENTER, APP_RUNTIME_HEADER_RIGHT} from '@plaatfm/extension-system/extension-points';
import {useCallback, useEffect} from 'react';
import type {ReactNode} from 'react';
import type {Resource} from '@plaatfm/core/client/rest/webdav';
import type {AppTopBarAction} from '@plaatfm/core/types/components/app_top_bar';
import {HeaderTitle, HeaderTopBar} from '@/components/shell/HeaderContent';
import {setHeaderContent} from '@plaatfm/core/store/header_content_store';
import DetailsPane from '@/components/shell/DetailsPane';
import LoadingScreen from '@/components/LoadingScreen';
import ErrorScreen from '@/components/ErrorScreen';
import {registerExtension} from '@plaatfm/extension-system/extension-types';
import {setViewing} from '@plaatfm/core/store/route_store';
import {closeAppView} from '@plaatfm/core/utils/navigation';
import {useDocumentTitle} from '@/hooks/document_title';

/**
 * These are the open file's own header contributions, so they belong to the
 * viewer and to nothing else. Unregistering on unmount is not enough on its
 * own -- a cleanup that runs late leaves the previous file's buttons sitting
 * in the next screen's header -- and visibility here is a rule, as it is for
 * the places sidebar, which already reads the same signal.
 */
const VIEWING = {context: 'app.navigation.viewing', isTrue: true} as const;

export default function AppWrapper({
    isLoading,
    loadingError,
    resource,
    subtitle,
    details,
    children,
    onClose,
    closeHref,
    tools,
    mainActions,
    menuActions,
}: {
    isLoading: boolean;
    loadingError?: {message: string} | null;
    resource?: Resource | null;
    /** AdwWindowTitle's second line, e.g. "4032 × 3024 · 2.8 MB". */
    subtitle?: string;
    /** The details pane, shown on the right. */
    details?: ReactNode;
    children: ReactNode;
    onClose?: () => void;
    closeHref?: string;
    /** The view's own controls, before the file actions in the end slot. */
    tools?: ReactNode;
    mainActions?: AppTopBarAction[];
    menuActions?: AppTopBarAction[];
}) {
    const showTopBar = !isLoading && !loadingError;

    // Every viewer and editor comes through here, so this is where the shell
    // learns a file is open -- not from a list of app ids, which would miss the
    // office frame, whose providers only exist once /app/list has answered.
    //
    // The editors pass `onClose` and no href, because closing has to go through
    // their unsaved-changes guard; the viewers pass an href. The back button
    // gets the same close either way.
    const close = useCallback(() => closeAppView(onClose, closeHref), [onClose, closeHref]);
    useEffect(() => setViewing(close), [close]);

    // The open file's name is the tab title while it is open -- every
    // viewer and editor comes through here, so no screen sets it itself.
    useDocumentTitle(resource?.name);

    const resourceName = resource?.name;

    // The header's content is published, not registered: see header_content_store.
    useEffect(() => {
        setHeaderContent({
            resourceName,
            subtitle,
            tools,
            mainActions: mainActions ?? [],
            menuActions: menuActions ?? [],
        });
    });

    useEffect(() => {
        if (!showTopBar || !resourceName) return;
        return registerExtension({
            id: 'app.runtime.app-title',
            type: 'customComponent',
            extensionPointIds: [APP_RUNTIME_HEADER_CENTER],
            isVisible: VIEWING,
            render: HeaderTitle,
        });
    }, [showTopBar, resourceName]);

    useEffect(() => {
        if (!showTopBar) return;
        return registerExtension({
            id: 'app.runtime.app-top-bar',
            type: 'customComponent',
            extensionPointIds: [APP_RUNTIME_HEADER_RIGHT],
            isVisible: VIEWING,
            render: HeaderTopBar,
        });
    }, [showTopBar]);

    if (isLoading) return <LoadingScreen />;
    if (loadingError) return <ErrorScreen error={loadingError} />;

    // The viewer is the toolbar view's content; the details pane is the
    // AdwOverlaySplitView nested in it, positioned at the end -- it overlays the
    // canvas once it collapses rather than taking a column from it.
    return <DetailsPane sidebar={details}>{children}</DetailsPane>;
}
