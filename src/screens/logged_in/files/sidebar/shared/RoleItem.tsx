import type {ShareRole} from '@plaatfm/core/client/rest/types';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkLabel from '@plaatfm/ui/GtkLabel';

/**
 * web-app-files/src/components/SideBar/Shares/Shared/RoleItem.vue: a role's
 * name plus its description, used inside RoleDropdown's option list.
 */
export default function RoleItem({role}: {role: ShareRole}) {
    return (
        <GtkBox className='shrink'>
            <GtkLabel className=''>{role.displayName}</GtkLabel>
            {role.description ? <GtkLabel className=''>{role.description}</GtkLabel> : null}
        </GtkBox>
    );
}
