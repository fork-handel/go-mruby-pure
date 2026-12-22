import Drop from '@plaatfm/ui/Drop';
import type {ShareRole} from '@plaatfm/core/client/rest/types';
import RoleItem from '@/screens/logged_in/files/sidebar/shared/RoleItem';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkImage from '@plaatfm/ui/GtkImage';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import GtkButton from '@plaatfm/ui/GtkButton';

/**
 * web-app-files/src/components/SideBar/Shares/Collaborators/RoleDropdown.vue:
 * a button showing the current role, opening a list of the available roles.
 * Reuses topbar/Drop.tsx (the app's existing oc-drop port) instead of building
 * a second dropdown primitive.
 */
export default function RoleDropdown({
    roles,
    selectedRoleId,
    onChange,
    disabled = false,
}: {
    roles: ShareRole[];
    selectedRoleId?: string;
    onChange: (role: ShareRole) => void;
    disabled?: boolean;
}) {
    const selected = roles.find((r) => r.id === selectedRoleId) ?? roles[0];

    if (roles.length <= 1) {
        return <GtkLabel className=''>{selected?.displayName ?? ''}</GtkLabel>;
    }

    return (
        <Drop
            label='Role'
            toggle={
                <GtkBox className='flex-row items-center gap-1'>
                    <GtkLabel className=''>{selected?.displayName ?? 'Select permission'}</GtkLabel>
                    <GtkImage name='chevron-down' className='' />
                </GtkBox>
            }
        >
            {(close) => (
                <GtkBox className='px-2'>
                    {roles.map((role) => (
                        <GtkButton
                            key={role.id}
                            accessibilityRole='button'
                            disabled={disabled}
                            onPress={() => {
                                onChange(role);
                                close();
                            }}
                            className={`w-full flex-row items-center justify-between rounded-sm px-2 py-2 ${
                                role.id === selected?.id ? '' : ''
                            }`}
                        >
                            <RoleItem role={role} />
                            {role.id === selected?.id ? <GtkImage name='check' className='' /> : null}
                        </GtkButton>
                    ))}
                </GtkBox>
            )}
        </Drop>
    );
}
