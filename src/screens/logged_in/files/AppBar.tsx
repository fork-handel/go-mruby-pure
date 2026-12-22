import {
    APP_FILES_FOLDER_VIEWS_FOLDER,
    APP_HEADER_END,
    APP_HEADER_LOCATION,
} from '@plaatfm/extension-system/extension-points';
import {useExtensionPoint} from '@/extensions/points';
import {useCallback, useEffect, useRef, type ComponentType, type ReactNode} from 'react';
import {useIsFocused} from 'expo-router';
import {Portal} from '@rn-primitives/portal';
import GtkActionBar from '@plaatfm/ui/GtkActionBar';
import GtkBox from '@plaatfm/ui/GtkBox';
import type {PathSegmentType} from '@plaatfm/ui/NautilusPathBar';
import {inFilesApp} from '@/screens/logged_in/files/inFilesApp';
import Breadcrumb from '@/screens/logged_in/files/Breadcrumb';
import ViewOptions from '@/screens/logged_in/files/ViewOptions';
import {registerExtension} from '@plaatfm/extension-system/extension-types';
import type {PointIdOf} from '@plaatfm/extension-system/extension-points';
import {pathNavigator, setAppBar} from '@plaatfm/core/store/app_bar_store';

import {debug} from '@plaatfm/ui/debug';

const log = debug('plaat:render');

const APPID = 'files';

/**
 * What the header bar needs as *data* rather than as a component, so a native
 * header (ContentHeaderBar.gtk.tsx -> the Adwaita HeaderBar) can draw the path bar and
 * the view menu itself. The live state lives in `src/store/app_bar_store.ts`.
 */
export {pathNavigator};

/**
 * AppBar.vue, minus its own bar. The view contributes its chrome to the one
 * header bar: the location (a path bar, or whatever `navigation` gives — for
 * Shares the view switcher *is* the location), the view options, and an
 * optional filter beside them. Only the selection's actions go to the bottom.
 *
 * `navigation` and `filter` are component types, not elements: an element is a
 * new object every render, which would re-register on every render and loop.
 */
export default function AppBar({
    root,
    rootType,
    path,
    driveId,
    folderPermissions,
    completions,
    onNavigate,
    navigation,
    filter,
    actions,
    viewPoint,
}: {
    root: string;
    /** setup_button_type()'s verdict for the root, which the caller's location knows. */
    rootType?: PathSegmentType;
    path: string;
    /** The drive `path` is relative to; omitted by the views with no single folder. */
    driveId?: string;
    /** DAV permission letters of the open folder (`path`), for the create menu's canCreate gate. */
    folderPermissions?: string;
    /** Absolute paths the location entry completes against. */
    completions?: string[];
    onNavigate: (path: string) => void;
    navigation?: ComponentType;
    filter?: ComponentType;
    actions?: ReactNode;
    viewPoint?: PointIdOf<'folderView'>;
}) {
    const {folderView} = useExtensionPoint(viewPoint ?? APP_FILES_FOLDER_VIEWS_FOLDER);
    const views = folderView.map((folderView) => ({
        name: folderView.name,
        label: folderView.label,
    }));
    const wire = JSON.stringify({root, rootType: rootType ?? 'mount', path, driveId, folderPermissions, views});

    // Every mounted screen has an AppBar, but they all register the same ids --
    // the one on screen owns the header, or they unregister each other forever.
    const focused = useIsFocused();
    log('AppBar', {root, path, focused});

    useEffect(() => {
        log('AppBar wire', {focused});
        if (focused) setAppBar(JSON.parse(wire));
    }, [wire, focused]);

    // The handler is read through a ref so a caller passing an inline arrow does
    // not re-register the header extension on every render (spec 10: stable
    // identity, guarded writes).
    const onNavigateRef = useRef(onNavigate);
    onNavigateRef.current = onNavigate;
    const navigate = useCallback((target: string) => onNavigateRef.current(target), []);

    useEffect(() => {
        pathNavigator.navigate = navigate;
        return () => {
            if (pathNavigator.navigate === navigate) delete pathNavigator.navigate;
        };
    }, [navigate]);

    useEffect(() => {
        if (!focused) return;
        log('AppBar register header.location');
        const Location = navigation;
        return registerExtension({
            id: 'app.files.header.location',
            type: 'customComponent',
            extensionPointIds: [APP_HEADER_LOCATION],
            isVisible: inFilesApp,
            render:
                Location ??
                (() => (
                    <Breadcrumb
                        root={root}
                        rootType={rootType}
                        path={path}
                        completions={completions}
                        onNavigate={navigate}
                    />
                )),
        });
        // A fresh array every render would re-register every render, so the
        // dependency is its contents, exactly as `wire` is above.
    }, [root, rootType, path, completions?.join('\n'), navigate, navigation]);

    useEffect(() => {
        if (!focused) return;
        log('AppBar register header.end');
        const Filter = filter;
        return registerExtension({
            id: 'app.files.header.end',
            type: 'customComponent',
            extensionPointIds: [APP_HEADER_END],
            isVisible: inFilesApp,
            render: () => (
                <GtkBox className='flex-row items-center gap-2'>
                    {Filter ? <Filter /> : null}
                    <ViewOptions point={viewPoint} />
                </GtkBox>
            ),
        });
    }, [viewPoint, filter]);

    if (!actions) return null;

    // The selection's actions take the footer's place, not a row under the header.
    return (
        <Portal name='files-batch-actions' hostName='footer'>
            <GtkActionBar className='h-[54px] md:h-[47px]'>{actions}</GtkActionBar>
        </Portal>
    );
}
