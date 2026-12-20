import {switchToServer} from '@/actions/app/server';
import {logout} from '@/actions/remote/session';
import {useSavedAccounts} from '@/hooks/saved_accounts';
import {useServerUrl} from '@/context/server';
import GtkBox from '@/components/adw/GtkBox';
import GtkButton from '@/components/adw/GtkButton';
import GtkImage from '@/components/adw/GtkImage';
import GtkLabel from '@/components/adw/GtkLabel';
import {navigateToAppRoot} from '@/utils/navigation';
import AdwDialog from '@/components/adw/AdwDialog';

/**
 * Ported from mattermost-mobile's servers list
 * (app/screens/home/channel_list/servers): one row per server, the active one
 * marked, and each row offering log out or remove. Accounts come from
 * `useSavedAccounts()` (servers with saved keychain credentials), keyed by
 * server URL.
 */
export default function ServerSwitcher({onClose}: {onClose: () => void}) {
    const accounts = useSavedAccounts();
    const activeServerUrl = useServerUrl();

    const switchTo = async (serverUrl: string) => {
        onClose();
        await switchToServer(serverUrl);
    };

    return (
        <AdwDialog title='Servers' onClose={onClose} contentWidth={360}>
            <GtkBox className='gap-1 p-4'>
                {accounts.map((account) => {
                    const active = account.serverUrl === activeServerUrl;
                    return (
                        <GtkBox key={account.serverUrl} className='flex-row items-center gap-1'>
                            <GtkButton
                                accessibilityRole='button'
                                accessibilityLabel={`Switch to ${account.displayName}`}
                                onPress={() => void switchTo(account.serverUrl)}
                                className='min-w-0 flex-1 flex-row items-center gap-2 px-2 py-2'
                            >
                                <GtkImage name={active ? 'check' : 'server'} />
                                <GtkBox className='min-w-0 flex-1'>
                                    <GtkLabel className='' numberOfLines={1}>
                                        {account.displayName || account.serverUrl.replace(/^https?:\/\//, '')}
                                    </GtkLabel>
                                    {account.displayName ? (
                                        <GtkLabel className='' numberOfLines={1}>
                                            {account.serverUrl.replace(/^https?:\/\//, '')}
                                        </GtkLabel>
                                    ) : null}
                                </GtkBox>
                            </GtkButton>

                            {active ? (
                                <GtkButton
                                    accessibilityRole='button'
                                    accessibilityLabel={`Log out of ${account.serverUrl}`}
                                    onPress={() => void (activeServerUrl && logout(activeServerUrl, undefined))}
                                    className='p-2'
                                >
                                    <GtkImage name='log-out' className='' />
                                </GtkButton>
                            ) : null}

                            <GtkButton
                                accessibilityRole='button'
                                accessibilityLabel={`Remove ${account.serverUrl}`}
                                onPress={() =>
                                    void logout(account.serverUrl, undefined, {
                                        removeServer: true,
                                        skipServerLogout: true,
                                    })
                                }
                                className='p-2'
                            >
                                <GtkImage name='trash-2' className='' />
                            </GtkButton>
                        </GtkBox>
                    );
                })}

                <GtkButton
                    accessibilityRole='button'
                    onPress={() => {
                        onClose();
                        navigateToAppRoot();
                    }}
                    className='mt-1 flex-row items-center gap-2 px-2 py-2'
                >
                    <GtkImage name='plus' />
                    <GtkLabel className=''>Add server</GtkLabel>
                </GtkButton>
            </GtkBox>
        </AdwDialog>
    );
}
