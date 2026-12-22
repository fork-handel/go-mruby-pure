import AdwStatusPage from '@plaatfm/ui/AdwStatusPage';
import {FlashList} from '@shopify/flash-list';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkLabel from '@plaatfm/ui/GtkLabel';

export type ExtensionInfo = {
    name: string;
    icon?: string;
    version?: string;
    loaded: boolean;
};

/**
 * components/Extensions/ExtensionsList.vue: a name/version/status table, sorted
 * client-side and filtered by `filterTerm`. `oc-table`'s `#name`/`#status` slots
 * become a single row layout; the icon/version/status cells collapse into a
 * name+badge row (there is no separate `oc-icon` set here, just the app-wide
 * status colors already used for user login state — see users/UsersList.tsx).
 */
export default function ExtensionsList({
    extensions,
    filterTerm = '',
}: {
    extensions: ExtensionInfo[];
    filterTerm?: string;
}) {
    const term = filterTerm.toLowerCase();
    const filtered = term ? extensions.filter((e) => e.name.toLowerCase().includes(term)) : extensions;
    const items = [...filtered].sort((a, b) => a.name.localeCompare(b.name));

    return (
        <GtkBox className='flex-1'>
            <GtkBox className='h-[42px] flex-row items-center border-b px-4'>
                <GtkLabel className='min-w-0 flex-1'>Name</GtkLabel>
                <GtkLabel className='w-16 text-right'>Version</GtkLabel>
                <GtkLabel className='w-20 text-right'>Status</GtkLabel>
            </GtkBox>
            <FlashList
                // So an empty list still gives AdwStatusPage a box to centre in.
                contentContainerStyle={{flexGrow: 1}}
                data={items}
                keyExtractor={(item) => item.name}
                ListEmptyComponent={<AdwStatusPage icon='puzzle' title='No apps found.' />}
                renderItem={({item}) => (
                    <GtkBox className='h-[42px] flex-row items-center px-4'>
                        <GtkLabel numberOfLines={1} className='min-w-0 flex-1'>
                            {item.name}
                        </GtkLabel>
                        <GtkLabel className='w-16 text-right'>{item.version || '—'}</GtkLabel>
                        <GtkBox className='w-20 items-end'>
                            <GtkBox className={`rounded-sm px-2 py-0.5 ${item.loaded ? '' : ''}`}>
                                <GtkLabel className={`text-xs ${item.loaded ? '' : ''}`}>
                                    {item.loaded ? 'Active' : 'Failed'}
                                </GtkLabel>
                            </GtkBox>
                        </GtkBox>
                    </GtkBox>
                )}
            />
        </GtkBox>
    );
}
