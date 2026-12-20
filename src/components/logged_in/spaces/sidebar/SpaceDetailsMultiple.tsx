import type {Drive} from '@/api/rest/types';
import {formatSize} from '@/extensions/files/components/ResourceSize';
import GtkBox from '@/components/adw/GtkBox';
import GtkImage from '@/components/adw/GtkImage';
import GtkLabel from '@/components/adw/GtkLabel';

/**
 * web-pkg/src/components/SideBar/Spaces/Details/SpaceDetailsMultiple.vue:
 * a "N spaces selected" header over a total/remaining/used quota list.
 * `Drive` has no `disabled` flag, so the Vue original's Enabled/Disabled
 * counts are omitted (see report). Takes an array, so unlike SpaceDetails
 * it isn't wrapped as a single-resource SideBarPanel.
 */
export default function SpaceDetailsMultiple({spaces}: {spaces: Drive[]}) {
    const total = spaces.reduce((sum, s) => sum + (s.quota?.total ?? 0), 0);
    const remaining = spaces.reduce((sum, s) => sum + (s.quota?.remaining ?? 0), 0);
    const used = spaces.reduce((sum, s) => sum + (s.quota?.used ?? 0), 0);

    const rows: [string, string][] = [
        ['Total quota:', formatSize(total)],
        ['Remaining quota:', formatSize(remaining)],
        ['Used quota:', formatSize(used)],
    ];

    return (
        <GtkBox className='p-4'>
            <GtkBox className='mb-6 items-center'>
                <GtkImage name='folder-open' className='' />
                <GtkLabel className='mt-1'>
                    {spaces.length} {spaces.length === 1 ? 'space' : 'spaces'} selected
                </GtkLabel>
            </GtkBox>
            {rows.map(([term, definition]) => (
                <GtkBox key={term} className='flex-row justify-between py-1'>
                    <GtkLabel className=''>{term}</GtkLabel>
                    <GtkLabel className=''>{definition}</GtkLabel>
                </GtkBox>
            ))}
        </GtkBox>
    );
}
