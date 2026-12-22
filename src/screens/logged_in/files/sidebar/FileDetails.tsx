import {APP_FILES_SIDEBAR_FILE_DETAILS_TABLE} from '@plaatfm/extension-system/extension-points';
import {Image as UniwindImage} from 'expo-image';
import {useEffect, useState} from 'react';
import type {Resource} from '@plaatfm/core/client/rest/webdav';
import {canTag} from '@plaatfm/core/store/capabilities_store';
import {usePrefs} from '@/hooks/prefs';
import ContextualHelper from '@/components/ContextualHelper';
import {tagsHelp} from '@/screens/logged_in/files/sidebar/contextualHelpers';
import {fetchFileVersions} from '@plaatfm/core/commands/remote/version';
import type {FileVersion} from '@plaatfm/core/client/rest/versions';
import {usePreviewSource} from '@plaatfm/core/queries/usePreviewSource';
import AdwActionRow from '@plaatfm/ui/AdwActionRow';
import AdwPreferencesGroup from '@plaatfm/ui/AdwPreferencesGroup';
import AdwSpinner from '@plaatfm/ui/AdwSpinner';
import MotionPhotoOverlay from '@/screens/logged_in/files/MotionPhotoOverlay';
import ResourceIcon from '@/screens/logged_in/files/ResourceIcon';
import ResourceStatusIndicators from '@/screens/logged_in/files/ResourceStatusIndicators';
import {formatSize} from '@/screens/logged_in/files/ResourceSize';
import WebDavDetails from '@/screens/logged_in/files/sidebar/WebDavDetails';
import TagsSelect from '@/screens/logged_in/files/sidebar/TagsSelect';
import CustomComponentTarget from '@/extensions/CustomComponentTarget';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkButton from '@plaatfm/ui/GtkButton';
import GtkImage from '@plaatfm/ui/GtkImage';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import AdwStatusPage from '@plaatfm/ui/AdwStatusPage';
import {cn} from '@plaatfm/ui/cn';
import {useServerUrl} from '@plaatfm/core/context/server';
import {getSource} from '@plaatfm/core/client/useWebdavSource';

/** web-app-files/src/components/SideBar/Details/FileDetails.vue's `hasDeletionDate`. */
function deletedAt(resource: Resource): string | undefined {
    return (resource as Resource & {deletedAt?: string}).deletedAt;
}

/** FileDetails.vue's `formatDateRelative`. */
function relative(date: string) {
    const delta = Date.now() - new Date(date).getTime();
    const minutes = Math.round(delta / 60000);
    if (Math.abs(minutes) < 60) return `${minutes} minutes ago`;
    const hours = Math.round(minutes / 60);
    if (Math.abs(hours) < 24) return `${hours} hours ago`;
    return `${Math.round(hours / 24)} days ago`;
}

function dimensions(resource: Resource) {
    const {width, height} = (resource.image ?? {}) as {width?: number; height?: number};
    return width && height ? `${width} × ${height}` : undefined;
}

/** Everything above the file, which is where it lives. */
function location(resource: Resource) {
    return resource.path.split('/').filter(Boolean).slice(0, -1).join('/');
}

/**
 * FileDetails.vue's `resourceContentsText` with `showSizeInformation: false`:
 * a folder is described by what is in it, a file by how big it is.
 */
function contents(resource: Resource) {
    if (resource.type !== 'folder') return formatSize(resource.size);
    const items = (resource as Resource & {childCount?: number}).childCount;
    if (items === undefined) return formatSize(resource.size);
    return `${items} ${items === 1 ? 'item' : 'items'}`;
}

/**
 * web-app-files/src/components/SideBar/Details/FileDetails.vue: the preview
 * tile, the sharing line, the property list, then the tags editor.
 */
export default function FileDetails({
    resource,
    driveId,
    previewEnabled = true,
    tagsEnabled = true,
    currentUserId,
    onOpenVersions,
}: {
    resource: Resource;
    driveId: string;
    previewEnabled?: boolean;
    tagsEnabled?: boolean;
    /** For the Owner row's "(me)", as FileDetails.vue's `ownedByCurrentUser`. */
    currentUserId?: string;
    onOpenVersions?: () => void;
}) {
    const serverUrl = useServerUrl();
    const webDavUrl = serverUrl ? (getSource(serverUrl, driveId, resource.path)?.uri ?? '') : '';
    const versionable = resource.type === 'file';
    const [versions, setVersions] = useState<FileVersion[]>([]);
    const [versionsLoading, setVersionsLoading] = useState(false);
    const [versionsError, setVersionsError] = useState(false);
    useEffect(() => {
        if (!versionable || !serverUrl || !resource.id) {
            setVersions([]);
            setVersionsLoading(false);
            setVersionsError(false);
            return;
        }
        let cancelled = false;
        setVersionsLoading(true);
        setVersionsError(false);
        void fetchFileVersions(serverUrl, resource.id).then(({versions: v, error}) => {
            if (cancelled) return;
            setVersionsLoading(false);
            if (error || !v) {
                setVersionsError(true);
                return;
            }
            setVersions(v);
        });
        return () => {
            cancelled = true;
        };
    }, [versionable, serverUrl, resource.id]);

    const {webDavDetails} = usePrefs();
    // ImageDimension.Medium, as FileDetails.vue asks for, through the shared
    // preview queue the rest of the thumbnails use.
    const {source: preview, onSettled} = usePreviewSource(driveId, resource, {
        width: 448,
        height: 448,
    });
    const showPreview = previewEnabled && resource.hasPreview && !!preview;

    const owner = resource.owner?.displayName;
    const sharedBy = resource.sharedBy?.map(({displayName}) => displayName).join(',');
    const ownedByMe = !!currentUserId && resource.owner?.id === currentUserId;
    const indicators = (resource.shareTypes ?? []).length > 0;

    const pixels = dimensions(resource);
    const where = location(resource);

    const rows = (
        <>
            <Property label='Kind' value={resource.mime ?? (resource.type === 'folder' ? 'Folder' : 'File')} />

            {pixels ? <Property label='Dimensions' value={pixels} /> : null}

            {deletedAt(resource) ? (
                <Property label='Deleted at' value={new Date(deletedAt(resource)!).toLocaleString()} />
            ) : null}

            {resource.mtime ? (
                <AdwActionRow
                    title='Last modified'
                    onPress={versions.length ? onOpenVersions : undefined}
                    suffix={<Value>{new Date(resource.mtime).toLocaleString()}</Value>}
                />
            ) : null}

            {resource.locked && resource.lockOwner ? (
                <Property
                    label='Locked via'
                    value={
                        resource.lockTime
                            ? `${resource.lockOwner} (${relative(resource.lockTime)})`
                            : resource.lockOwner
                    }
                />
            ) : null}

            {resource.shareRoot ? <Property label='Shared via' value={resource.shareRoot} /> : null}

            {sharedBy ? <Property label='Shared by' value={sharedBy} /> : null}

            {owner && owner !== sharedBy ? (
                <Property label='Owner' value={ownedByMe ? `${owner} (me)` : owner} />
            ) : null}

            <Property label='Size' value={contents(resource)} />

            {where ? <Property label='Location' value={where} /> : null}

            {webDavDetails && resource.path ? <WebDavDetails webDavPath={resource.path} webDavUrl={webDavUrl} /> : null}

            {/* FileDetails.vue's table slot: extensions add their own rows here. */}
            <CustomComponentTarget extensionPoint={APP_FILES_SIDEBAR_FILE_DETAILS_TABLE} />

            {versionable && versions.length ? (
                <AdwActionRow
                    title='Version'
                    onPress={onOpenVersions}
                    suffix={<Value>{String(versions.length)}</Value>}
                />
            ) : null}
        </>
    );

    const hasContent =
        !!resource.mtime ||
        !!owner ||
        resource.type === 'file' ||
        indicators ||
        versions.length > 0 ||
        !!deletedAt(resource);

    if (!hasContent) {
        return <AdwStatusPage compact icon='info' title='No information to display' />;
    }

    return (
        <GtkBox className={cn('gap-4')}>
            {/* Not `items-center`: the preview is width:100%, which measures as 0
          against a cross-axis-centred parent. The children centre themselves. */}
            <GtkBox className={cn('justify-center p-4')}>
                <MotionPhotoOverlay driveId={driveId} resource={resource}>
                    {showPreview ? (
                        <UniwindImage
                            source={preview}
                            accessibilityLabel={resource.name}
                            contentFit='contain'
                            transition={100}
                            onLoadEnd={onSettled}
                            style={{height: 160, alignSelf: 'stretch'}}
                        />
                    ) : (
                        <GtkBox className={cn('items-center')}>
                            <ResourceIcon resource={resource} size='size-22' />
                        </GtkBox>
                    )}
                </MotionPhotoOverlay>
            </GtkBox>

            {indicators ? (
                <GtkBox className={cn('flex-row items-center gap-2 px-1')}>
                    <ResourceStatusIndicators resource={resource} />
                    <GtkLabel className={cn('')}>{sharingInformation(resource)}</GtkLabel>
                </GtkBox>
            ) : null}

            <AdwPreferencesGroup
                title='Properties'
                suffix={
                    versionsLoading ? (
                        <AdwSpinner />
                    ) : versionsError ? (
                        <GtkButton accessibilityLabel='Version information could not be loaded'>
                            <GtkImage name='triangle-alert' size={14} className={cn('')} />
                        </GtkButton>
                    ) : null
                }
            >
                {rows}
            </AdwPreferencesGroup>

            {tagsEnabled && canTag(serverUrl) ? (
                <AdwPreferencesGroup
                    title='Tags'
                    suffix={<ContextualHelper title={tagsHelp.title} text={tagsHelp.text} />}
                >
                    <GtkBox className={cn('p-2')}>
                        <TagsSelect resource={resource} />
                    </GtkBox>
                </AdwPreferencesGroup>
            ) : null}
        </GtkBox>
    );
}

/** FileDetails.vue's `detailSharingInformation`. */
function sharingInformation(resource: Resource) {
    return resource.type === 'folder' ? 'This folder has been shared.' : 'This file has been shared.';
}

function Value({children}: {children: string}) {
    return (
        <GtkLabel numberOfLines={1} className={cn('max-w-[150px]')}>
            {children}
        </GtkLabel>
    );
}

function Property({label, value}: {label: string; value: string}) {
    return <AdwActionRow title={label} suffix={<Value>{value}</Value>} />;
}
