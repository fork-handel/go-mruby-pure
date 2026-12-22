import type {User} from '@plaatfm/core/client/rest/types';
import AdwPreferencesGroup from '@plaatfm/ui/AdwPreferencesGroup';
import AdwSpinner from '@plaatfm/ui/AdwSpinner';
import AdwStatusPage from '@plaatfm/ui/AdwStatusPage';
import MembersRoleSection from '@/screens/logged_in/admin-settings/groups/sidebar/MembersRoleSection';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkSearchBar from '@plaatfm/ui/GtkSearchBar';
import {cn} from '@plaatfm/ui/cn';

/**
 * Groups/SideBar/MembersPanel.vue. The Vue component owns its own fetch
 * (getGroup with `expand: ['members']`) and local pagination — here `members`
 * comes in as a prop (the route wires listGroupMembers), and pagination is
 * dropped in favour of one scrolling list, the simplification the files list
 * makes too.
 */
export default function MembersPanel({
    members,
    isLoading = false,
    filterTerm,
    onFilterChange,
}: {
    members: User[];
    isLoading?: boolean;
    filterTerm: string;
    onFilterChange: (term: string) => void;
}) {
    const term = filterTerm.trim().toLowerCase();
    const filtered = term ? members.filter((member) => member.displayName.toLowerCase().includes(term)) : members;

    return (
        <GtkBox className={cn('gap-3')}>
            <GtkSearchBar
                value={filterTerm}
                onChangeText={onFilterChange}
                placeholder='Search for members'
                className={cn('w-full')}
            />

            {isLoading ? (
                <GtkBox className={cn('items-center p-4')}>
                    <AdwSpinner />
                </GtkBox>
            ) : filtered.length === 0 ? (
                <AdwStatusPage icon='users' title='No members found' />
            ) : (
                <AdwPreferencesGroup title='Members'>
                    <MembersRoleSection members={filtered} />
                </AdwPreferencesGroup>
            )}
        </GtkBox>
    );
}
