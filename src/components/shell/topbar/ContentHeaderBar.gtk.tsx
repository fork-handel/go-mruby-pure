import {isEnabled, menuArgs} from '@plaatfm/extension-system/menuItem';
import {
    APP_FILES_UPLOAD_MENU,
    APP_HEADER_LOCATION,
    APP_RUNTIME_DETAILS,
    APP_RUNTIME_PRIMARY_ACTION,
    useExtensionPoint,
} from '@plaatfm/extension-system/extension-points';
import {flatten, type FlatNode} from '@plaatfm/extension-system/external-apps/flatten';
import {useModels} from '@plaatfm/extension-system/external-apps/models';
import {useEffect, useRef} from 'react';
import {useExtensionBus} from '@plaatfm/extension-system/bus';
import {useAppBar} from '@/hooks/app_bar';
import {pathNavigator} from '@/store/app_bar_store';
import {useCreateOrUpload} from '@/components/logged_in/files/FilesCreateOrUploadMenu';
import {
    closeSearch,
    openSearch,
    setSearchTerm,
    submitSearch,
} from '@/components/logged_in/shell/topbar/GlobalSearchBar';
import {useSearchBar} from '@/hooks/search_bar';
import {setViewMode, toggleHiddenFiles, type ViewMode} from '@/store/prefs_store';
import {usePrefs} from '@/hooks/prefs';
import {clearSelection, selectAll} from '@/store/selection_store';
import {useActiveSelection} from '@/hooks/selection';
import {toggleSideBar} from '@/store/side_bar_store';
import {useSideBar} from '@/hooks/side_bar';

type ContentHeaderModel = {
    selection: {count: number; total: number} | null;
    /** The path bar: one entry per crumb, last is the open folder. */
    path: MenuItem[];
    /** The View button's menu: the folder views, then Show Hidden Files. */
    view: MenuItem[];
    /** Nautilus keeps the search toggle pressed while the entry is up. */
    search: {active: boolean; term: string};
    /** The split button: `files` sits on the face, `other` behind the arrow. */
    primary: {label: string; icon: string; files: MenuItem[]; other: MenuItem[]} | null;
    /** Whatever else fills the primary-action slot, resolved to widgets-as-data. */
    primaryNodes: FlatNode[];
    /** The details toggle, null until a screen registers a pane. */
    details: {shown: boolean} | null;
};

/** `icon` is the Lucide name the web uses; the shell maps it to a GTK one. */
type MenuItem = {id: string; label: string; icon?: string; checked?: boolean};

/**
 * The path bar's root draws a real icon, so this one carries the symbolic name
 * get_gicon() returns rather than a Lucide name the shell would have to map.
 */
const ROOT_ICONS: Record<string, string> = {
    root: 'drive-harddisk-symbolic',
    home: 'user-home-symbolic',
    starred: 'starred-symbolic',
    recent: 'document-open-recent-symbolic',
    mount: 'folder-remote-symbolic',
    trash: 'user-trash-symbolic',
    network: 'folder-remote-symbolic',
    computer: 'computer-symbolic',
};

function post(model: ContentHeaderModel) {
    (
        globalThis as {webkit?: {messageHandlers?: Record<string, {postMessage(m: string): void}>}}
    ).webkit?.messageHandlers?.plaatContentHeader?.postMessage(JSON.stringify(model));
}

/**
 * The content pane's header bar for the GTK shell, which draws it as a real
 * Adwaita HeaderBar -- so this renders nothing and only publishes what the bar
 * should contain, taking back the id of whatever was activated. The same
 * bridge App#bridge already uses (linux/lib/plaat_fm/app.rb).
 */
export default function ContentHeaderBar({
    appId,
}: {
    appId: string;
    showSidebar?: boolean;
    showSidebarButton?: boolean;
    onToggleSidebar?: () => void;
}) {
    const {root, rootType, path, views} = useAppBar();
    const {active: searching, term} = useSearchBar();
    const {owner: selectionOwner, resources: selected, available} = useActiveSelection();
    const {viewMode, showHiddenFiles} = usePrefs();
    const {open: detailsOpen, forceOpen} = useSideBar();

    const crumbs = path.split('/').filter(Boolean);

    // The open folder comes off `appBar`, which now carries the drive beside the
    // path -- so this no longer has to reconstruct the route's own
    // `driveAliasAndItem` from the url to get at one.
    const {context, onUploadFiles, onUploadFolder, onUploadMedia} = useCreateOrUpload();
    const {menuItem: createCandidates} = useExtensionPoint(APP_FILES_UPLOAD_MENU);
    const {request} = useExtensionBus();
    const createActions = context
        ? createCandidates
              .filter((item) => isEnabled(item, context))
              .sort((a, b) => (a.priority ?? 100) - (b.priority ?? 100))
        : [];

    // The slot the web build renders with CustomComponentTarget. Only a
    // contributed extension carries a node; the files app's own button is a
    // React component, so the native split button below still draws that one.
    const {customComponent: primarySlot} = useExtensionPoint(APP_RUNTIME_PRIMARY_ACTION);

    // The path bar is the files app's own extension, behind its own rule. The
    // crumbs are built here rather than rendered, so the rule is read off the
    // slot instead of being restated -- empty slot, no path bar.
    const {customComponent: locationSlot} = useExtensionPoint(APP_HEADER_LOCATION);
    const {customComponent: detailPanes} = useExtensionPoint(APP_RUNTIME_DETAILS);
    const data = useModels();
    const primary = flatten(primarySlot, data);
    const handlers = useRef(new Map<string, (value?: unknown) => void>());
    handlers.current = primary.handlers;

    // `create-new-file-<ext>` is one creatable type; the folder and the shortcut
    // belong with the uploads behind the arrow, as they do on the web button.
    const isFileType = (id: string) => id.includes('create-new-file-');
    const uploads: MenuItem[] = [];
    if (onUploadFiles) uploads.push({id: 'upload:files', label: 'Files Upload', icon: 'upload'});
    if (onUploadFolder) uploads.push({id: 'upload:folder', label: 'Folder Upload', icon: 'upload'});
    if (onUploadMedia) uploads.push({id: 'upload:media', label: 'Media Upload', icon: 'image'});

    const model: ContentHeaderModel = {
        selection: selected.length ? {count: selected.length, total: available.length} : null,
        path: !locationSlot.length
            ? []
            : [
                  {id: 'path:/', label: root, icon: ROOT_ICONS[rootType ?? 'mount']},
                  ...crumbs.map((label: string, i: number) => ({
                      id: `path:/${crumbs.slice(0, i + 1).join('/')}`,
                      label,
                  })),
              ],
        view: [
            ...views.map((view: {name: string; label: string}) => ({
                id: `view:${view.name}`,
                label: view.label,
                checked: viewMode === view.name,
            })),
            {id: 'view:hidden', label: 'Show Hidden Files', checked: showHiddenFiles},
        ],
        search: {active: searching, term},
        // No React slot here: this bar is drawn natively, so it builds the primary
        // action from the same upload-menu actions the slot's component reads.
        // Gated like the path bar: both are the files app's, and the slot carries
        // its rule. Without this its button lingers over the next app's screen.
        primary:
            locationSlot.length && (createActions.length || uploads.length)
                ? {
                      label: 'New',
                      icon: 'plus',
                      files: createActions
                          .filter((action) => isFileType(action.id))
                          .map((action) => ({id: `create:${action.id}`, label: action.label, icon: action.icon})),
                      other: [
                          ...createActions
                              .filter((action) => !isFileType(action.id))
                              .map((action) => ({
                                  id: `create:${action.id}`,
                                  label: action.label,
                                  icon: action.icon,
                              })),
                          ...uploads,
                      ],
                  }
                : null,
        primaryNodes: primary.nodes,
        details: detailPanes.length ? {shown: forceOpen ?? detailsOpen} : null,
    };

    // Serialised so the effect only fires when the bar actually changes.
    const wire = JSON.stringify(model);
    useEffect(() => post(JSON.parse(wire) as ContentHeaderModel), [wire]);

    useEffect(() => {
        const invoke = (id: string, value?: unknown) => {
            if (handlers.current.has(id)) return handlers.current.get(id)?.(value);
            if (id.startsWith('search:set:')) return setSearchTerm(id.slice(11));

            // The view resolves a crumb, exactly as the web path bar's onNavigate does.
            if (id.startsWith('path:')) return pathNavigator.navigate?.(id.slice(5));

            if (id.startsWith('view:')) {
                const name = id.slice(5);
                return void (name === 'hidden' ? toggleHiddenFiles() : setViewMode(name as ViewMode));
            }

            if (id.startsWith('create:')) {
                const action = createActions.find((candidate) => `create:${candidate.id}` === id);
                return void (action && context && request(action.action, menuArgs(action, context)));
            }

            const run: Record<string, () => void> = {
                'upload:files': () => onUploadFiles?.(),
                'upload:folder': () => onUploadFolder?.(),
                'upload:media': () => onUploadMedia?.(),
                'selection:cancel': () => clearSelection(selectionOwner),
                'selection:all': () => selectAll(selectionOwner),
                'search:open': openSearch,
                'search:close': closeSearch,
                'search:submit': submitSearch,
                'details:toggle': toggleSideBar,
            };

            run[id]?.();
        };

        (globalThis as {__plaatContentHeader?: {invoke(id: string, value?: unknown): void}}).__plaatContentHeader = {
            invoke,
        };
        return () => {
            delete (globalThis as {__plaatContentHeader?: unknown}).__plaatContentHeader;
        };
    }, [createActions, context, onUploadFiles, onUploadFolder, onUploadMedia, selectionOwner]);

    return null;
}
