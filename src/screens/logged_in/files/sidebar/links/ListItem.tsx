import type {Permission} from '@plaatfm/core/client/rest/types';
import ExpirationDateIndicator from '@/screens/logged_in/files/sidebar/shared/ExpirationDateIndicator';
import CopyLink from '@/screens/logged_in/files/sidebar/links/CopyLink';
import EditDropdown from '@/screens/logged_in/files/sidebar/links/EditDropdown';
import AdwActionRow from '@plaatfm/ui/AdwActionRow';
import Drop from '@plaatfm/ui/Drop';
import GtkButton from '@plaatfm/ui/GtkButton';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkImage from '@plaatfm/ui/GtkImage';
import GtkLabel from '@plaatfm/ui/GtkLabel';

const LINK_TYPE_LABELS: Record<string, string> = {
    view: 'View',
    edit: 'Can edit',
    upload: 'Can upload',
    createOnly: 'File request',
    blocksDownload: 'Secure view',
    internal: 'Internal',
};

/**
 * web-app-files/src/components/SideBar/Shares/Links/ListItem.vue: one row for
 * a public link: its name, its type as a dropdown, and the "⋮" menu.
 * Dropped versus web: the "shared via parent" indicator, which needs
 * indirect/ancestor info Permission does not carry.
 */
export default function LinkListItem({
    permission,
    driveId,
    itemId,
    isModifiable = false,
    onExpirationChange,
    onTypeChange,
    onDelete,
}: {
    permission: Permission;
    driveId: string;
    itemId?: string;
    isModifiable?: boolean;
    onExpirationChange?: (expirationDateTime: string | null) => void;
    onTypeChange?: (type: string) => void;
    onDelete?: () => void;
}) {
    const link = permission.link;
    if (!link) return null;

    return (
        <GtkBox testID='links.row' className='flex-row items-center justify-between p-2'>
            <GtkBox className='min-w-0 flex-1 flex-row items-center gap-2'>
                <GtkBox className='size-9 items-center justify-center'>
                    <GtkImage name='link' className='' />
                </GtkBox>
                <GtkBox className='min-w-0 flex-1'>
                    <GtkLabel numberOfLines={1} className=''>
                        {link['@libre.graph.displayName'] || 'Link'}
                    </GtkLabel>
                    {isModifiable && onTypeChange ? (
                        <Drop
                            label='Change link type'
                            toggle={
                                <GtkLabel className=''>
                                    {(link.type && LINK_TYPE_LABELS[link.type]) ?? link.type ?? 'Link'}
                                </GtkLabel>
                            }
                        >
                            {(close) => (
                                <GtkBox>
                                    {Object.entries(LINK_TYPE_LABELS).map(([type, label]) => (
                                        <GtkButton
                                            key={type}
                                            accessibilityRole='button'
                                            accessibilityState={{selected: type === link.type}}
                                            onPress={() => {
                                                onTypeChange(type);
                                                close();
                                            }}
                                        >
                                            <AdwActionRow title={label} />
                                        </GtkButton>
                                    ))}
                                </GtkBox>
                            )}
                        </Drop>
                    ) : (
                        <GtkLabel className=''>
                            {(link.type && LINK_TYPE_LABELS[link.type]) ?? link.type ?? 'Link'}
                        </GtkLabel>
                    )}
                </GtkBox>
            </GtkBox>
            <GtkBox className='flex-row items-center'>
                {permission.hasPassword ? (
                    <GtkImage name='lock' accessibilityLabel='This link is password-protected' className='p-1' />
                ) : null}
                {permission.expirationDateTime ? (
                    <ExpirationDateIndicator expirationDateTime={permission.expirationDateTime} />
                ) : null}
                <CopyLink webUrl={link.webUrl ?? ''} />
                <EditDropdown
                    hasPassword={!!permission.hasPassword}
                    expirationDateTime={permission.expirationDateTime}
                    isModifiable={isModifiable}
                    name={link['@libre.graph.displayName'] || 'Link'}
                    driveId={driveId}
                    itemId={itemId}
                    permissionId={permission.id ?? ''}
                    onExpirationChange={(date) => onExpirationChange?.(date)}
                    onDelete={() => onDelete?.()}
                />
            </GtkBox>
        </GtkBox>
    );
}
