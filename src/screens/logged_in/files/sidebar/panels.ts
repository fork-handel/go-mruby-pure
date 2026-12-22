import {isEnabled, menuArgs} from '@/extensions/menuItem';
import {APP_FILES_SIDEBAR_ACTIONS, GLOBAL_FILES_SIDEBAR} from '@plaatfm/extension-system/extension-points';
import {useExtensionPoint} from '@/extensions/points';
import {createElement, useEffect, useState} from 'react';
import {Linking} from 'react-native';
import {distinctUntilChanged, map} from 'rxjs/operators';
import type {Resource} from '@plaatfm/core/client/rest/webdav';
import type {MenuSelection} from '@plaatfm/extension-system/menuItem';
import {useServerUrl} from '@plaatfm/core/context/server';
import {getVersionSource} from '@plaatfm/core/client/useWebdavSource';
import {fetchActivities} from '@plaatfm/core/commands/remote/activity';
import {observeActivitiesForServer} from '@plaatfm/core/queries/servers/activity';
import {canCreatePublicLinks, canShare} from '@plaatfm/core/store/capabilities_store';
import {openSideBarPanel} from '@plaatfm/core/store/side_bar_store';
import {fetchFileVersions, restoreFileVersion} from '@plaatfm/core/commands/remote/version';
import type {FileVersion} from '@plaatfm/core/client/rest/versions';
import {fetchResourcesByPath} from '@plaatfm/core/commands/remote/resource';
import type {SideBarPanel} from '@/components/shell/SideBar';
import {actionRow, group, node, panelNodes, properties, property, status} from '@/components/shell/sidebar/nodes';
/** The panel names this host renders itself; anything else at the point is a contribution. */
export const BUILTIN_PANEL_NAMES: ReadonlySet<string> = new Set([
    'no-selection',
    'no-selection-trash',
    'details',
    'details-multiple',
    'actions',
    'sharing',
    'versions',
    'activities',
    'exif',
    'audio-meta',
]);
import {isIncomingShareResource, isSpaceRoot, isTrashResource} from '@plaatfm/core/client/domain';
import {can, Permission} from '@/utils/resource_permissions';
import {evaluate} from '@plaatfm/extension-system/visibility';
import {getAppContext} from '@/extensions/points';
import {getNavigation} from '@plaatfm/core/store/route_store';
import type {Candidate} from '@/screens/logged_in/files/sidebar/collaborators/invite/InviteCollaboratorForm';
import FileActions from '@/screens/logged_in/files/sidebar/FileActions';
import FileDetails from '@/screens/logged_in/files/sidebar/FileDetails';
import FileDetailsMultiple from '@/screens/logged_in/files/sidebar/FileDetailsMultiple';
import FileVersions from '@/screens/logged_in/files/sidebar/FileVersions';
import NoSelection from '@/screens/logged_in/files/sidebar/NoSelection';
import TrashNoSelection from '@/screens/logged_in/files/sidebar/TrashNoSelection';
import SharesPanel from '@/screens/logged_in/files/sidebar/SharesPanel';
import ActivitiesPanel, {interpolate} from '@/screens/logged_in/files/sidebar/ActivitiesPanel';
import ExifPanel, {exifRows} from '@/screens/logged_in/files/sidebar/ExifPanel';
import AudioMetaPanel, {audioRows} from '@/screens/logged_in/files/sidebar/AudioMetaPanel';
import {multipleRows} from '@/screens/logged_in/files/sidebar/FileDetailsMultiple';
import {useExtensionBus} from '@plaatfm/extension-system/bus';
import type {MenuItemExtension} from '@plaatfm/extension-system/extension-types';
import {formatSize} from '@/screens/logged_in/files/ResourceSize';
import {parentPath} from '@plaatfm/core/utils/path';
import {fetchPermissions} from '@plaatfm/core/commands/remote/share';
import {observeSharesForResourceForServer, shareToPermission} from '@plaatfm/core/queries/servers/share';
import type {Activity, Permission as SharePermission} from '@plaatfm/core/client/rest/types';
import type ShareModel from '@plaatfm/core/database/models/server/share';

const hasEntries = (record: Record<string, unknown> | undefined) => !!record && Object.keys(record).length > 0;

/**
 * useCanListShares: the sharing API has to be on; a space root and a trashed
 * item are out, and an incoming share depends on whether you may read its
 * permissions.
 */
const canListShares = (serverUrl: string, resource: Resource) => {
    if (!canShare(serverUrl) || isSpaceRoot(resource) || isTrashResource(resource)) return false;
    if (isIncomingShareResource(resource)) return can(resource, Permission.Updateable);
    return true;
};

/** useCanListVersions: files only, never from the trash. */
const canListVersions = (resource: Resource) => resource.type === 'file' && !isTrashResource(resource);

/** Panels a third party registered at `global.files.sidebar`, next to the builtins below. */
function useContributedPanels(context: {resources: Resource[]; ctx?: MenuSelection}): SideBarPanel[] {
    const serverUrl = useServerUrl();
    const {sidebarPanel} = useExtensionPoint(GLOBAL_FILES_SIDEBAR);
    return sidebarPanel
        .filter(
            (panel) =>
                !BUILTIN_PANEL_NAMES.has(panel.name) &&
                evaluate(panel.isVisible, {app: getAppContext(serverUrl), ...context}),
        )
        .map((panel) => ({
            id: panel.name,
            label: panel.label(),
            icon: 'puzzle',
            render: () => createElement(panel.component, context),
        }));
}

/**
 * Every panel's GTK form. The shell cannot take React, so each panel says the
 * same thing twice: once as a component for the web build, once as nodes here.
 * They are built from the data the component reads, so neither can drift
 * without the other going wrong first.
 */

const dimensions = (resource: Resource) => {
    const {width, height} = (resource.image ?? {}) as {width?: number; height?: number};
    return width && height ? `${width} \u00d7 ${height}` : undefined;
};

/** Everything above the file, which is where it lives. */
const location = (resource: Resource) => resource.path.split('/').filter(Boolean).slice(0, -1).join(' / ');

/** FileDetails.vue's definition list. */
function detailsRows(resource: Resource): [string, string][] {
    const rows: [string, string][] = [['Kind', resource.mime ?? (resource.type === 'folder' ? 'Folder' : 'File')]];

    const pixels = dimensions(resource);
    if (pixels) rows.push(['Dimensions', pixels]);
    if (resource.type === 'file') rows.push(['Size', formatSize(resource.size)]);
    if (resource.mtime) rows.push(['Modified', new Date(resource.mtime).toLocaleDateString()]);
    if (resource.owner?.displayName) rows.push(['Owner', resource.owner.displayName]);

    const where = location(resource);
    if (where) rows.push(['Location', where]);

    return rows;
}

const detailsNodes = (resource: Resource) =>
    panelNodes(() => [
        properties('Properties', detailsRows(resource)),
        ...(resource.tags?.length
            ? [
                  group(
                      'Tags',
                      resource.tags.map((tag) => node('AdwActionRow', {title: tag})),
                  ),
              ]
            : []),
    ]);

const multipleNodes = (resources: Resource[]) => panelNodes(() => [properties('Properties', multipleRows(resources))]);

/** FileActions.vue: what the selection can do, each row running it. */
const actionsNodes = (
    ctx: MenuSelection,
    contributed: MenuItemExtension[],
    request: ReturnType<typeof useExtensionBus>['request'],
) =>
    panelNodes((on) => {
        const actions = contributed
            .filter((item) => isEnabled(item, ctx))
            .sort((a, b) => (a.priority ?? 100) - (b.priority ?? 100));
        if (!actions.length) return [status('circle-play', 'No actions available')];

        return [
            group(
                '',
                actions.map((action) =>
                    actionRow(
                        action.label,
                        on(() => request(action.action, menuArgs(action, ctx))),
                        {
                            icon: action.icon ?? 'dot',
                            suffix: action.shortcut,
                        },
                    ),
                ),
            ),
        ];
    });

/** A collaborator's name, or the link's own, as FileShares/FileLinks show it. */
const shareName = (permission: SharePermission) =>
    permission.link?.['@libre.graph.displayName'] ||
    permission.grantedToV2?.user?.displayName ||
    permission.grantedToV2?.group?.displayName ||
    'Link';

const shareNodes = (permissions: SharePermission[]) =>
    panelNodes(() => {
        const people = permissions.filter((permission) => !permission.link);
        const links = permissions.filter((permission) => permission.link);

        if (!people.length && !links.length) {
            return [status('user-plus', 'This item is not shared')];
        }

        return [
            ...(people.length
                ? [
                      group(
                          'Shared with',
                          people.map((permission) =>
                              node(
                                  'AdwActionRow',
                                  {
                                      title: shareName(permission),
                                      subtitle: (permission.roles ?? []).join(', '),
                                  },
                                  {prefix: [node('GtkImage', {name: 'user-plus', size: 16})]},
                              ),
                          ),
                      ),
                  ]
                : []),
            ...(links.length
                ? [
                      group(
                          'Links',
                          links.map((permission) =>
                              node(
                                  'AdwActionRow',
                                  {
                                      title: shareName(permission),
                                      subtitle: permission.link?.webUrl ?? '',
                                  },
                                  {
                                      prefix: [
                                          node('GtkImage', {
                                              name: permission.hasPassword ? 'lock' : 'link',
                                              size: 16,
                                          }),
                                      ],
                                  },
                              ),
                          ),
                      ),
                  ]
                : []),
        ];
    });

const activityNodes = (activities: Activity[]) =>
    panelNodes(() =>
        activities.length
            ? [
                  group(
                      '',
                      activities.map((activity) =>
                          node('AdwActionRow', {
                              title: interpolate(activity),
                              subtitle: new Date(activity.times.recordedTime).toLocaleString(),
                          }),
                      ),
                  ),
              ]
            : [status('activity', 'No activities')],
    );

const versionNodes = (versions: {key: string; mtime: string; size: number}[], onRevert: (key: string) => void) =>
    panelNodes((on) =>
        versions.length
            ? [
                  group(
                      '',
                      versions.map((version) =>
                          actionRow(
                              new Date(version.mtime).toLocaleString(),
                              on(() => onRevert(version.key)),
                              {subtitle: formatSize(version.size), icon: 'rotate-ccw'},
                          ),
                      ),
                  ),
              ]
            : [status('git-branch', 'No versions available for this file')],
    );

function matchesResourceActivity(activity: {template?: unknown}, resourceId: string) {
    const template = activity.template as Activity['template'] | undefined;
    const vars = template?.variables as Record<string, {id?: string}> | undefined;
    if (!vars) return false;
    return Object.values(vars).some((v) => v && typeof v === 'object' && (v as {id?: string}).id === resourceId);
}

const sameActivities = (a: Activity[], b: Activity[]) => {
    return (
        a.length === b.length &&
        a.every((activity, index) => {
            const other = b[index];
            return (
                activity.id === other.id &&
                activity.times.recordedTime === other.times.recordedTime &&
                JSON.stringify(activity.template) === JSON.stringify(other.template)
            );
        })
    );
};

function useResourceActivities(serverUrl: string, resourceId: string | undefined) {
    const [activities, setActivities] = useState<Activity[]>([]);
    useEffect(() => {
        if (!serverUrl || !resourceId) {
            setActivities([]);
            return;
        }
        let sub: {unsubscribe: () => void} | undefined;
        try {
            sub = observeActivitiesForServer(serverUrl)
                .pipe(
                    map((models) =>
                        models
                            .filter((a) => matchesResourceActivity(a as unknown as {template?: unknown}, resourceId))
                            .map(
                                (a) =>
                                    ({
                                        id: (a as unknown as {activityId?: string}).activityId || a.id,
                                        times: (a.times as Activity['times']) ?? {recordedTime: ''},
                                        template: (a.template as Activity['template']) ?? {message: '', variables: {}},
                                    }) as Activity,
                            ),
                    ),
                    distinctUntilChanged(sameActivities),
                )
                .subscribe(setActivities);
        } catch {
            setActivities([]);
        }
        void fetchActivities(serverUrl, `itemid:${resourceId}`);
        return () => sub?.unsubscribe();
    }, [serverUrl, resourceId]);
    return activities;
}

const sameShares = (a: ShareModel[], b: ShareModel[]) => {
    return (
        a.length === b.length &&
        a.every((share, index) => share.id === b[index].id && share.rawJson === b[index].rawJson)
    );
};

/**
 * The resource's shares observed from the database, mirroring
 * `useResourceActivities` above: subscribe to the synced rows (shares for
 * this resource), narrow by raw payload identity, and fire
 * `fetchPermissions` as the sync trigger. The panel used to copy the fetch
 * payload into state, going stale on any other write to the Share table.
 */
function useResourceShares(serverUrl: string | undefined, driveId: string | undefined, resourceId: string | undefined) {
    const [shares, setShares] = useState<ShareModel[]>([]);
    useEffect(() => {
        if (!serverUrl || !driveId || !resourceId) {
            setShares([]);
            return;
        }
        let sub: {unsubscribe: () => void} | undefined;
        try {
            sub = observeSharesForResourceForServer(serverUrl, resourceId)
                .pipe(distinctUntilChanged(sameShares))
                .subscribe(setShares);
        } catch {
            setShares([]);
        }
        void fetchPermissions(serverUrl, driveId, resourceId);
        return () => sub?.unsubscribe();
    }, [serverUrl, driveId, resourceId]);
    return shares;
}

export function useSideBarPanels({
    resources,
    ctx,
    isTrash = false,
    candidates = [],
    currentUserId,
}: {
    resources: Resource[];
    ctx?: MenuSelection;
    isTrash?: boolean;
    candidates?: Candidate[];
    currentUserId?: string;
}): SideBarPanel[] {
    const contributed = useContributedPanels({resources, ctx});
    const serverUrl = useServerUrl();
    const resource = resources.length === 1 ? resources[0] : undefined;
    const versionable = !!ctx && !!resource && canListVersions(resource);
    const [versions, setVersions] = useState<FileVersion[]>([]);
    useEffect(() => {
        if (!versionable || !serverUrl || !resource?.id) {
            setVersions([]);
            return;
        }
        let cancelled = false;
        void fetchFileVersions(serverUrl, resource.id).then(({versions: v}) => {
            if (!cancelled && v) setVersions(v);
        });
        return () => {
            cancelled = true;
        };
    }, [versionable, serverUrl, resource?.id]);

    const onRestoreVersion = async (versionKey: string) => {
        if (!serverUrl || !ctx?.driveId || !resource?.id || !resource?.path) return;
        const {error} = await restoreFileVersion(serverUrl, ctx.driveId, resource.id, versionKey, resource.path);
        if (error) return;
        const refreshed = await fetchFileVersions(serverUrl, resource.id);
        if (refreshed.versions) setVersions(refreshed.versions);
        void fetchResourcesByPath(serverUrl, ctx.driveId, parentPath(resource.path));
    };
    // Both panels draw themselves twice -- as React, and as nodes for the GTK
    // shell -- so their data is subscribed here rather than inside the
    // component (useResourceShares above; permissions are the synced Share
    // rows mapped back to Permission payloads).
    const shareModels = useResourceShares(
        resource && serverUrl && canListShares(serverUrl, resource) ? serverUrl : undefined,
        ctx?.driveId,
        resource?.id,
    );
    const permissions: SharePermission[] = shareModels.map(shareToPermission);
    const activities = useResourceActivities(serverUrl, isTrash ? undefined : resource?.id);
    const {menuItem: sidebarActions} = useExtensionPoint(APP_FILES_SIDEBAR_ACTIONS);
    const {request} = useExtensionBus();

    if (resources.length === 0) {
        return [
            {
                id: 'details',
                label: 'Details',
                isRoot: true,
                render: () => createElement(isTrash ? TrashNoSelection : NoSelection),
                nodes: () =>
                    panelNodes(() => [
                        isTrash
                            ? status('trash-2', 'Select a trash bin to view details')
                            : status('pointer', 'Select a file or folder to view details'),
                    ]),
            },
            ...contributed,
        ];
    }

    if (resources.length > 1) {
        return [
            {
                id: 'details',
                label: 'Details',
                isRoot: true,
                render: () => createElement(FileDetailsMultiple, {resources}),
                nodes: () => multipleNodes(resources),
            },
            ...contributed,
        ];
    }

    const panels: SideBarPanel[] = [
        {
            id: 'details',
            label: 'Details',
            isRoot: true,
            render: () =>
                createElement(FileDetails, {
                    resource: resource!,
                    driveId: ctx?.driveId ?? '',
                    currentUserId,
                    onOpenVersions: versionable ? () => openSideBarPanel('versions') : undefined,
                }),
            nodes: () => detailsNodes(resource!),
        },
    ];

    // useFileSideBars.ts: no actions panel on a space root -- a project space
    // has its own, and the personal root has none.
    if (ctx && !isSpaceRoot(resource!)) {
        panels.push({
            id: 'actions',
            label: 'Actions',
            icon: 'circle-play',
            render: () => createElement(FileActions, {ctx: {...ctx, resources: [resource!]}}),
            nodes: () => actionsNodes({...ctx, resources: [resource!]}, sidebarActions, request),
        });
    }

    if (ctx) {
        if (canListShares(ctx.serverUrl, resource!)) {
            panels.push({
                id: 'sharing',
                label: 'Shares',
                icon: 'user-plus',
                render: () =>
                    createElement(SharesPanel, {
                        driveId: ctx.driveId,
                        itemId: resource!.id,
                        isFolder: resource!.type === 'folder',
                        canShare: canShare(ctx.serverUrl),
                        showLinks: canCreatePublicLinks(ctx.serverUrl),
                        canCreateLinks: canCreatePublicLinks(ctx.serverUrl),
                        currentUserId,
                        candidates,
                        resource: resource!,
                    }),
                nodes: () => shareNodes(permissions),
            });
        }

        if (!isTrash) {
            panels.push({
                id: 'activities',
                label: 'Activities',
                icon: 'activity',
                render: () => createElement(ActivitiesPanel, {resource: resource!}),
                nodes: () => activityNodes(activities),
            });
        }
    }

    if (resource?.type === 'file' && (hasEntries(resource.image) || hasEntries(resource.photo))) {
        panels.push({
            id: 'exif',
            label: 'Image Info',
            icon: 'image',
            render: () => createElement(ExifPanel, {resource: resource!}),
            nodes: () => panelNodes(() => [properties('', exifRows(resource!))]),
        });
    }

    if (resource?.type === 'file' && hasEntries(resource.audio)) {
        panels.push({
            id: 'audio-meta',
            label: 'Audio Info',
            icon: 'music',
            render: () => createElement(AudioMetaPanel, {resource: resource!}),
            nodes: () => panelNodes(() => [properties('', audioRows(resource!))]),
        });
    }

    if (versionable && canListVersions(resource!)) {
        panels.push({
            id: 'versions',
            label: 'Versions',
            icon: 'git-branch',
            render: () =>
                createElement(FileVersions, {
                    versions,
                    // useFileSideBars.ts: `isReadOnly: !isFilesAppActive` -- versions
                    // are only restorable from the browser, not from inside a viewer.
                    isReadOnly: getNavigation().viewing,
                    onRevert: (version) => {
                        void onRestoreVersion(version.key);
                    },
                    onDownload: (version) => {
                        if (!serverUrl) return;
                        const source = getVersionSource(serverUrl, resource!.id, version.key);
                        if (source) void Linking.openURL(source.uri);
                    },
                }),
            nodes: () =>
                versionNodes(versions, (key) => {
                    void onRestoreVersion(key);
                }),
        });
    }

    return [...panels, ...contributed];
}
