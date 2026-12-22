import type {Group} from '@plaatfm/core/client/rest/types';
import AdwActionRow from '@plaatfm/ui/AdwActionRow';
import AdwPreferencesGroup from '@plaatfm/ui/AdwPreferencesGroup';
import AdwStatusPage from '@plaatfm/ui/AdwStatusPage';
import GroupInfoBox from '@/screens/logged_in/admin-settings/groups/sidebar/GroupInfoBox';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import {cn} from '@plaatfm/ui/cn';

/**
 * Groups/SideBar/DetailsPanel.vue as an AdwPreferencesGroup. Admin group
 * selection is multi-select, so this takes the full selection and switches
 * on its length rather than one `resource`.
 */
export default function DetailsPanel({groups}: {groups: Group[]}) {
    if (groups.length === 0) {
        return <AdwStatusPage icon='users' title='Select a group to view details' />;
    }

    if (groups.length > 1) {
        return <AdwStatusPage icon='users' title={`${groups.length} groups selected`} />;
    }

    const group = groups[0];

    return (
        <GtkBox className={cn('gap-4')}>
            <GroupInfoBox group={group} />

            <AdwPreferencesGroup title='Group'>
                <AdwActionRow
                    title='Group name'
                    suffix={
                        <GtkLabel numberOfLines={1} className={cn('max-w-[180px]')}>
                            {group.displayName}
                        </GtkLabel>
                    }
                />
                <AdwActionRow
                    title='Members'
                    suffix={<GtkLabel className={cn('')}>{String(group.members?.length ?? 0)}</GtkLabel>}
                />
                {group.groupTypes?.includes('ReadOnly') ? (
                    <AdwActionRow title='Read-only' subtitle='This group is managed elsewhere and cannot be edited' />
                ) : null}
            </AdwPreferencesGroup>
        </GtkBox>
    );
}
