import SecurityManager from '@plaatfm/core/managers/security_manager';
import {CopilotKitProvider} from '@copilotkit/react-native/headless';
import {Portal, PortalHost} from '@rn-primitives/portal';
import {APP_RUNTIME_DETAILS, APP_RUNTIME_SIDEBAR} from '@plaatfm/extension-system/extension-points';
import {useExtensionPoint} from '@/extensions/points';
import {usePathname} from 'expo-router';
import {useEffect, useState, type ReactNode} from 'react';
import {StyleSheet, useWindowDimensions} from 'react-native';
import {resolveCopilotUrl} from '@plaatfm/core/client/rest/copilot';
import {getRequestHeaders} from '@plaatfm/core/client/useWebdavSource';
import {useServerUrl} from '@plaatfm/core/context/server';
import {useWebConfig} from '@plaatfm/core/utils/web_config';
import CopilotToolBridge from '@/components/shell/copilot/CopilotToolBridge';
import EmbedActions from '@/screens/logged_in/files/EmbedActions';
import AppQuickActions from '@/components/shell/AppQuickActions';
import MessageBar from '@/components/shell/MessageBar';
import ToastHost from '@/components/shell/ToastHost';
import PickerHost from '@/screens/logged_in/files/LocationPicker';
import SkipTo from '@/components/shell/SkipTo';
import AdwApplicationWindow from '@plaatfm/ui/AdwApplicationWindow';
import AdwOverlaySplitView from '@plaatfm/ui/AdwOverlaySplitView';
import {useAppChrome} from '@/lib/external-app/chrome';
import AdwToolbarView from '@plaatfm/ui/AdwToolbarView';
import GtkBox from '@plaatfm/ui/GtkBox';
import ContentHeaderBar from '@/components/shell/topbar/ContentHeaderBar';
import {TABLET_BREAKPOINT} from '@/components/shell/AppFloatingActionButton';
import {appIdForRoute, setRoute} from '@plaatfm/core/store/route_store';
import {closeSideBar} from '@plaatfm/core/store/side_bar_store';
import {useSideBar} from '@/hooks/side_bar';
import {logDebug} from '@plaatfm/core/utils/log';

/** `--spacing-sidebar`, for the arithmetic the class form cannot be measured by. */
const PLACES_WIDTH = 260;
const DETAILS_WIDTH = 360;

/**
 * The chrome around the home routes: places sidebar, details pane, header bars,
 * copilot and the global UI hosts.
 *
 * This is this app's `screens/home/channel_list/channel_list.tsx`. Mattermost
 * renders the shell from the channel-list screen inside `(home)`; this app has
 * many home routes instead of tabs, so the home group's layout renders it
 * around the route slot. The authenticated layout above only gates and
 * composes providers -- it never fetches, resets or subscribes (specs/10 §6).
 */
export default function HomeShell({children}: {children: ReactNode}) {
    const pathname = usePathname();
    const {width} = useWindowDimensions();
    const serverUrl = useServerUrl();
    logDebug('HomeShell: rendering', serverUrl);
    // The app the route belongs to, which is what scopes every per-app point.
    const appId = appIdForRoute(pathname);
    useEffect(() => setRoute(pathname), [pathname]);
    // refs use_home_effects: apply the active server's security policies
    // (MAM enrollment, jailbreak, biometrics, screen capture) at home mount.
    useEffect(() => {
        void SecurityManager.start();
    }, []);
    // What the app on screen asked of the chrome around it -- contacts wants a
    // wider sidebar for its list.
    const chrome = useAppChrome(appId);

    // Nautilus collapses at its own breakpoint and turns the sidebar button on
    // there; collapsing hides the sidebar and uncollapsing shows it, which is
    // what AdwOverlaySplitView does to show-sidebar when it is not pinned.
    const collapsed = width < TABLET_BREAKPOINT;
    const [showSidebar, setShowSidebar] = useState(!collapsed);
    useEffect(() => setShowSidebar(!collapsed), [collapsed]);

    // Whether there is a navigation pane at all is a rule, not a condition
    // here: `app.runtime.sidebar` is empty when no registered sidebar passes
    // its isVisible -- today, when a file is open.
    const {customComponent: panes} = useExtensionPoint(APP_RUNTIME_SIDEBAR);
    const Sidebar = panes[0]?.render;

    // The details pane is the same arrangement at the other end: the screen
    // registers it, the window gives it a column of its own beside the content
    // -- never under the content's header bar.
    const {customComponent: detailPanes} = useExtensionPoint(APP_RUNTIME_DETAILS);
    const Details = detailPanes[0]?.render;

    const {open: detailsOpen, forceOpen} = useSideBar();

    // The details pane is nested inside the places one, so what it competes for
    // is the window minus whatever column the places pane is holding -- not the
    // window. Collapsing on the raw width would leave a 1200px window showing a
    // 260px sidebar, a 360px details column and a squeezed remainder, all still
    // in "wide" mode.
    const placesColumn =
        !collapsed && Sidebar && showSidebar
            ? typeof chrome.sidebarWidth === 'number'
                ? chrome.sidebarWidth
                : PLACES_WIDTH
            : 0;
    const detailsCollapsed = width - placesColumn < TABLET_BREAKPOINT;

    // No runtime configured, no copilot. The provider otherwise spends every
    // page trying to reach one and shows its own error toast over the app.
    const {copilotRuntimeUrl} = useWebConfig(serverUrl);

    const shell = (
        <AdwApplicationWindow>
            <SkipTo target='web-content-main'>Skip to main</SkipTo>

            {/* One header bar per pane, each inside its own toolbar view: the seam
            is the split view's, so neither bar draws the other's half. Below
            the collapse width the sidebar becomes an overlay over the content
            rather than a column beside it. */}
            <AdwOverlaySplitView
                sidebarWidth={chrome.sidebarWidth}
                collapsed={collapsed}
                showSidebar={!!Sidebar && showSidebar}
                onHide={() => setShowSidebar(false)}
                sidebar={Sidebar ? <Sidebar /> : null}
            >
                <AdwOverlaySplitView
                    sidebarPosition='end'
                    sidebarWidth={DETAILS_WIDTH}
                    collapsed={detailsCollapsed}
                    showSidebar={!!Details && (forceOpen ?? detailsOpen)}
                    onHide={closeSideBar}
                    sidebar={Details ? <Details /> : null}
                >
                    <AdwToolbarView
                        topBar={
                            chrome.showContentHeader === false ? undefined : (
                                <ContentHeaderBar
                                    appId={appId}
                                    showSidebar={showSidebar}
                                    showSidebarButton={collapsed && !!Sidebar}
                                    onToggleSidebar={() => setShowSidebar((shown) => !shown)}
                                />
                            )
                        }
                        bottomBar={<PortalHost name='footer' />}
                    >
                        <GtkBox nativeID='web-content-main' className='min-h-0 flex-1'>
                            {children}
                        </GtkBox>
                    </AdwToolbarView>
                </AdwOverlaySplitView>
            </AdwOverlaySplitView>

            <PortalHost name='bottom-drawer' />
            {/* The 'popover' PortalHost lives in the root layout, above the navigator
                stack: hosted here it paints under dialog routes, burying dropdowns
                opened from inside a dialog. */}
            <Portal name='embed-actions' hostName='footer'>
                <EmbedActions />
            </Portal>

            <AppQuickActions />
            <MessageBar />
            {/* Floating notifications: toasts overlay the content
          instead of taking rows in the window's column layout. */}
            <GtkBox
                style={StyleSheet.absoluteFill}
                pointerEvents='box-none'
                className='z-50 items-center justify-end gap-2 p-4'
            >
                <ToastHost />
            </GtkBox>
            <PickerHost />
        </AdwApplicationWindow>
    );

    logDebug('HomeShell: shell assembled', serverUrl);
    if (!copilotRuntimeUrl || !serverUrl) {
        return shell;
    }

    return (
        <CopilotKitProvider
            runtimeUrl={resolveCopilotUrl(serverUrl, copilotRuntimeUrl)}
            headers={() => getRequestHeaders(serverUrl) as Record<string, string>}
        >
            <CopilotToolBridge />
            {shell}
        </CopilotKitProvider>
    );
}
