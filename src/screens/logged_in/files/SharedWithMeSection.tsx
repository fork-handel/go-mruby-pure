import type {PointIdOf} from '@plaatfm/extension-system/extension-points';
import {useState} from 'react';
import type {Resource} from '@plaatfm/core/client/rest/webdav';
import NoContentMessage from '@/components/NoContentMessage';
import ListInfo from '@/screens/logged_in/files/ListInfo';
import ResourceList from '@/screens/logged_in/files/ResourceList';
import type {ExtensionPoint} from '@plaatfm/extension-system/extension-types';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import GtkButton from '@plaatfm/ui/GtkButton';

/**
 * Port of web-app-files/src/components/Shares/SharedWithMeSection.vue: a
 * titled section of incoming shares, with an empty state, an optional "Show
 * more"/"Show less" toggle for long lists, and a ListInfo footer once
 * everything is shown.
 *
 * Not ported: the folder-view/sort-field switch (this app only has one list
 * view, ResourceList) and the per-row hide/unhide-share quick action slot —
 * ResourceList has no per-row action slot yet, and the "toggle-hide-share"
 * FILE_ACTIONS entry (actions/files.ts) already covers it from the actions
 * sheet. `app/(logged_in)/files/shares/with-me.tsx` renders its list directly
 * rather than through this component; this is a reusable alternative for a
 * host that wants the show-more/section framing (e.g. a shares overview).
 */
export default function SharedWithMeSection({
    title,
    items,
    loading,
    refreshing,
    onRefresh,
    onOpen,
    onAct,
    owner,
    showMoreToggle = false,
    showMoreToggleCount = 3,
    viewPoint,
}: {
    title: string;
    items: Resource[];
    loading?: boolean;
    refreshing?: boolean;
    onRefresh?: () => void;
    onOpen: (resource: Resource) => void;
    /** Long-press, or a tap while a selection is active. */
    onAct: (resources: Resource[]) => void;
    /** Selection-store owner for the underlying list. */
    owner?: string;
    showMoreToggle?: boolean;
    showMoreToggleCount?: number;
    viewPoint?: PointIdOf<'folderView'>;
}) {
    const [showMore, setShowMore] = useState(false);

    const hasMore = showMoreToggle && items.length > showMoreToggleCount;
    const visible = hasMore && !showMore ? items.slice(0, showMoreToggleCount) : items;

    return (
        <GtkBox className='min-h-0 flex-1'>
            <GtkLabel className='sr-only px-4 py-2'>
                {title} ({items.length})
            </GtkLabel>

            {items.length === 0 ? (
                <NoContentMessage
                    icon='handshake'
                    message='Nothing shared, yet'
                    callToAction='All received shares will show up here'
                />
            ) : (
                <ResourceList
                    owner={owner}
                    viewPoint={viewPoint}
                    resources={visible}
                    loading={loading}
                    refreshing={refreshing}
                    onRefresh={onRefresh}
                    onOpen={onOpen}
                    onAct={onAct}
                />
            )}

            {items.length > 0 ? (
                hasMore ? (
                    <GtkButton onPress={() => setShowMore((value) => !value)} className='mt-4 w-full items-center'>
                        <GtkLabel className=''>{showMore ? 'Show less' : 'Show more'}</GtkLabel>
                    </GtkButton>
                ) : (
                    <ListInfo resources={items} />
                )
            ) : null}
        </GtkBox>
    );
}
