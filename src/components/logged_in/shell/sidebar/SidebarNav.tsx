import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import {APP_SIDEBAR_NAV_BOTTOM, APP_SIDEBAR_NAV_MAIN} from '@/extension-system/extension-points';

import {fetchDrives} from '@/actions/remote/drive';
import {fetchMe} from '@/actions/remote/user';
import type {Space} from '@/api/domain';
import AdwAvatar from '@/components/adw/AdwAvatar';
import AdwSidebar from '@/components/adw/AdwSidebar';
import GtkBox from '@/components/adw/GtkBox';
import GtkButton from '@/components/adw/GtkButton';
import GtkImage from '@/components/adw/GtkImage';
import GtkLabel from '@/components/adw/GtkLabel';
import GtkProgressBar from '@/components/adw/GtkProgressBar';
import CustomComponentTarget from '@/extension-system/CustomComponentTarget';
import {formatSize} from '@/extensions/files/components/ResourceSize';
import SidebarNavItem from '@/components/logged_in/shell/sidebar/SidebarNavItem';
import {useNavItems} from '@/components/logged_in/shell/sidebar/useNavItems';
import {useServerUrl} from '@/context/server';
import useDidMount from '@/hooks/useDidMount';
import {cn} from '@/lib/cn';
import {observeSpaces} from '@/queries/servers/drive';
import {observeCurrentUser} from '@/queries/servers/user';
import {navigateToAccount} from '@/utils/navigation';
import UploadInfo from '@/components/logged_in/shell/UploadInfo';

import type UserModel from '@/database/models/server/user';
import type {Database} from '@nozbe/watermelondb';

type WithDatabaseArgs = {database: Database};

type Props = {
    appId: string;
    drives: Space[];
    me?: UserModel;
};

/**
 * SidebarNav.vue as AdwSidebar: the app's places, then the account row and the
 * personal drive's quota pinned to the bottom. The "New" button that used to
 * live here is the header bar's split button now.
 */
function SidebarNav({appId, drives, me}: Props) {
    const navItems = useNavItems(appId);
    const serverUrl = useServerUrl();

    useDidMount(() => {
        void fetchDrives(serverUrl);
        void fetchMe(serverUrl);
    });

    const personal = drives.find((drive) => drive.driveType === 'personal');
    const total = personal?.quota?.total ?? 0;
    const used = personal?.quota?.used ?? 0;
    const name = me?.displayName ?? '';

    return (
        <AdwSidebar
            // Fills the pane rather than setting its own width: the split view
            // owns that, and an app can ask for a wider one.
            className='w-full shrink-0'
            footer={
                <>
                    <UploadInfo />
                    {name ? (
                        // One button, as linux/lib/plaat_fm/window.rb's `account_row`
                        // is: a flat Gtk::Button whose child is avatar + label + the
                        // view-more icon. The dots are part of the target, not a second
                        // control beside it.
                        <GtkButton
                            accessibilityRole='button'
                            accessibilityLabel='Account settings'
                            onPress={() => navigateToAccount()}
                            className={cn('h-[38px] flex-row items-center gap-3 px-3', '')}
                        >
                            <AdwAvatar name={name} size={24} />
                            <GtkLabel numberOfLines={1} className={cn('min-w-0 flex-1')}>
                                {name}
                            </GtkLabel>
                            <GtkImage name='ellipsis-vertical' size={16} className={cn('')} />
                        </GtkButton>
                    ) : null}
                    {total ? (
                        <GtkProgressBar
                            fraction={used / total}
                            label={`${formatSize(used)} of ${formatSize(total)} used`}
                        />
                    ) : null}
                </>
            }
        >
            {navItems.length ? (
                <GtkBox className='gap-0.5 py-1.5'>
                    {navItems.map((item) => (
                        <SidebarNavItem
                            key={item.id}
                            name={item.name}
                            icon={item.icon}
                            href={item.href}
                            active={item.active}
                            onPress={item.onPress}
                        />
                    ))}
                </GtkBox>
            ) : null}
            <CustomComponentTarget extensionPoint={APP_SIDEBAR_NAV_MAIN} />
            <CustomComponentTarget extensionPoint={APP_SIDEBAR_NAV_BOTTOM} />
        </AdwSidebar>
    );
}

const enhanced = withObservables([], ({database}: WithDatabaseArgs) => ({
    drives: observeSpaces(database),
    me: observeCurrentUser(database),
}));

export default withDatabase(enhanced(SidebarNav));
