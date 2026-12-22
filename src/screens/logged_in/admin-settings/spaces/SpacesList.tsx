import {useState} from 'react';
import type {Drive} from '@plaatfm/core/client/rest/types';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkButton from '@plaatfm/ui/GtkButton';
import GtkColumnView, {type GtkColumn} from '@plaatfm/ui/GtkColumnView';
import GtkColumnViewRow from '@plaatfm/ui/GtkColumnViewRow';
import GtkImage from '@plaatfm/ui/GtkImage';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import ResourceIcon from '@/screens/logged_in/files/ResourceIcon';
import {formatSize} from '@/screens/logged_in/files/ResourceSize';
import {cn} from '@plaatfm/ui/cn';

type SortField = 'name' | 'quota' | 'mdate';

const COLUMNS: GtkColumn[] = [
    {key: 'name', label: 'Name', className: 'min-w-0 flex-1'},
    {key: 'quota', label: 'Quota', className: 'hidden w-32 justify-end sm:flex'},
    {key: 'mdate', label: 'Modified', className: 'hidden w-28 justify-end md:flex'},
];

function quotaLabel(space: Drive) {
    const q = space.quota;
    if (!q || !q.total) return 'Unrestricted';
    return `${formatSize(q.used ?? 0)} of ${formatSize(q.total)}`;
}

/**
 * components/Spaces/SpacesList.vue on the files app's table. `Drive` carries
 * no manager/member-count/indicator data (that lives on `SpaceResource` in
 * Vue), so those columns are dropped and total/used/remaining quota collapse
 * into one column. Sorting is local state, as it is for the extensions table.
 */
export default function SpacesList({
    spaces,
    selectedIds,
    onOpen,
    onToggleSelect,
    onToggleAll,
    onShowDetails,
    renderActions,
}: {
    spaces: Drive[];
    selectedIds: string[];
    onOpen: (space: Drive) => void;
    onToggleSelect: (space: Drive) => void;
    onToggleAll: () => void;
    onShowDetails: (space: Drive) => void;
    /** The per-row context-menu content (this app's spaces/ContextActions.tsx). */
    renderActions?: (space: Drive) => React.ReactNode;
}) {
    const [sortBy, setSortBy] = useState<SortField>('name');
    const [sortAscending, setSortAscending] = useState(true);

    const items = [...spaces].sort((a, b) => {
        const compared =
            sortBy === 'quota'
                ? (a.quota?.used ?? 0) - (b.quota?.used ?? 0)
                : sortBy === 'mdate'
                  ? String(a.lastModifiedDateTime ?? '').localeCompare(String(b.lastModifiedDateTime ?? ''))
                  : a.name.localeCompare(b.name);
        return sortAscending ? compared : -compared;
    });

    return (
        <GtkColumnView
            columns={COLUMNS}
            data={items}
            keyExtractor={(item) => item.id ?? ''}
            sortKey={sortBy}
            sortAscending={sortAscending}
            onSort={(key) => {
                if (key === sortBy) return setSortAscending((ascending) => !ascending);
                setSortBy(key as SortField);
                setSortAscending(true);
            }}
            selectable
            allSelected={items.length > 0 && selectedIds.length === items.length}
            someSelected={selectedIds.length > 0}
            onToggleAll={onToggleAll}
            empty='No spaces found.'
            renderRow={(item) => (
                <GtkColumnViewRow
                    selected={selectedIds.includes(item.id ?? '')}
                    selectable
                    selectLabel={`Select ${item.name}`}
                    onPress={() => (selectedIds.length ? onToggleSelect(item) : onOpen(item))}
                    onLongPress={() => onShowDetails(item)}
                    onToggleSelect={() => onToggleSelect(item)}
                >
                    <GtkBox className={cn('min-w-0 flex-1 flex-row items-center gap-2')}>
                        <ResourceIcon
                            resource={{
                                id: item.id ?? '',
                                name: item.name,
                                path: '/',
                                type: 'folder',
                                size: 0,
                                mtime: '',
                                permissions: '',
                                favorite: false,
                            }}
                            size='size-5'
                        />
                        <GtkLabel testID={item.name} numberOfLines={1} className={cn('min-w-0 flex-1')}>
                            {item.name}
                        </GtkLabel>
                    </GtkBox>

                    <GtkLabel className={cn('hidden w-32 text-right sm:flex')}>{quotaLabel(item)}</GtkLabel>

                    <GtkLabel className={cn('hidden w-28 text-right md:flex')}>
                        {item.lastModifiedDateTime ? new Date(item.lastModifiedDateTime).toLocaleDateString() : '--'}
                    </GtkLabel>

                    <GtkBox className={cn('w-16 flex-row items-center justify-end gap-1')}>
                        <GtkButton
                            accessibilityRole='button'
                            accessibilityLabel='Show details'
                            onPress={() => onShowDetails(item)}
                            className={cn('p-1')}
                        >
                            <GtkImage name='info' size={15} className={cn('')} />
                        </GtkButton>
                        {renderActions?.(item)}
                    </GtkBox>
                </GtkColumnViewRow>
            )}
        />
    );
}
