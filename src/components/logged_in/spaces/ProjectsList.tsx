import AdwStatusPage from '@/components/adw/AdwStatusPage';
import {FlashList} from '@shopify/flash-list';
import {RefreshControl} from 'react-native';
import type {Drive} from '@/api/rest/types';
import type {Resource} from '@/api/rest/webdav';
import GtkCheckButton from '@/components/adw/GtkCheckButton';
import ResourceIcon from '@/extensions/files/components/ResourceIcon';
import {formatSize} from '@/extensions/files/components/ResourceSize';
import GtkBox from '@/components/adw/GtkBox';
import GtkLabel from '@/components/adw/GtkLabel';
import GtkButton from '@/components/adw/GtkButton';

const COLUMNS = 4;

/** Renders a Drive through ResourceIcon's folder branch: no image/thumbnail on Drive yet. */
function spaceAsResource(space: Drive): Resource {
    return {
        id: space.id ?? '',
        name: space.name ?? '',
        path: '/',
        type: 'folder',
        size: 0,
        mtime: '',
        permissions: '',
        favorite: false,
    };
}

function quotaLabel(space: Drive) {
    if (!space.quota || !space.quota.total) return 'Unrestricted';
    return formatSize(space.quota.total);
}

/**
 * web-app-files/src/views/spaces/Projects.vue's grid, trimmed to the tile
 * view (Vue also has a table view and a search/sort/pagination app bar —
 * out of scope here, that's the route's job). No thumbnail/`resource.disabled`
 * on `Drive`, so tiles always show the folder icon and never gray out.
 * Pass already-filtered project spaces (`driveType === "project"`).
 */
export default function ProjectsList({
    spaces,
    selectedIds,
    refreshing,
    onRefresh,
    onOpen,
    onToggleSelect,
}: {
    spaces: Drive[];
    selectedIds: string[];
    refreshing?: boolean;
    onRefresh?: () => void;
    onOpen: (space: Drive) => void;
    onToggleSelect: (space: Drive) => void;
}) {
    return (
        <GtkBox className='flex-1 px-4 pt-2'>
            <FlashList
                // So an empty list still gives AdwStatusPage a box to centre in.
                contentContainerStyle={{flexGrow: 1}}
                data={spaces}
                numColumns={COLUMNS}
                keyExtractor={(item) => item.id ?? ''}
                refreshControl={
                    onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} /> : undefined
                }
                ListEmptyComponent={<AdwStatusPage icon='grid-2x2' title='No spaces found' />}
                renderItem={({item}) => {
                    const selected = item.id ? selectedIds.includes(item.id) : false;
                    return (
                        <GtkBox className='flex-1 p-1.5'>
                            {/* Same tile shape as ResourceTile: a plain
                                GtkButton stacks its children (the button
                                preset's base is flex-row, which squeezed
                                the icon and name side by side here). */}
                            <GtkButton
                                variant='plain'
                                testID={item.name}
                                onPress={() => (selectedIds.length ? onToggleSelect(item) : onOpen(item))}
                                data-selected={selected}
                                className='relative w-full flex-col items-center gap-1.5 rounded-[12px] p-1.5 hover:bg-[color-mix(in_srgb,var(--color-window-fg-color)_7%,transparent)] active:bg-[color-mix(in_srgb,var(--color-window-fg-color)_16%,transparent)] data-[selected=true]:bg-[color-mix(in_srgb,var(--color-accent-bg-color)_25%,transparent)]'
                            >
                                <GtkBox className='absolute left-1 top-1 z-10'>
                                    <GtkCheckButton
                                        checked={selected}
                                        label={`Select ${item.name ?? 'space'}`}
                                        onPress={() => onToggleSelect(item)}
                                        className='m-0 p-0.5'
                                    />
                                </GtkBox>
                                <GtkBox className='aspect-[16/9] w-full items-center justify-center overflow-hidden rounded-lg'>
                                    <ResourceIcon resource={spaceAsResource(item)} size='size-14' />
                                </GtkBox>
                                <GtkBox className='w-full items-center'>
                                    <GtkLabel
                                        numberOfLines={1}
                                        className='w-full text-center text-[13px] leading-tight text-window-fg-color'
                                    >
                                        {item.name}
                                    </GtkLabel>
                                    <GtkLabel className='w-full text-center text-[13px] leading-tight text-window-fg-color'>
                                        {quotaLabel(item)}
                                    </GtkLabel>
                                </GtkBox>
                            </GtkButton>
                        </GtkBox>
                    );
                }}
            />
        </GtkBox>
    );
}
