import {useState} from 'react';
import {Alert, Image, Platform} from 'react-native';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkButton from '@plaatfm/ui/GtkButton';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import AdwClamp from '@plaatfm/ui/AdwClamp';
import AdwActionRow from '@plaatfm/ui/AdwActionRow';
import AdwButtonRow from '@plaatfm/ui/AdwButtonRow';
import GtkImage from '@plaatfm/ui/GtkImage';
import {switchToServer} from '@plaatfm/core/commands/app/server';
import {logout} from '@plaatfm/core/commands/remote/session';
import {useSavedAccounts, type SavedAccount} from '@/hooks/saved_accounts';
import {Screens} from '@plaatfm/core/constants';
import {navigateToPath, navigateToScreen} from '@plaatfm/core/utils/navigation';
import {getOriginServerUrl} from '@/utils/origin_server';

// mattermost-mobile servers_list/server_item: `server_list.server_item.<display name, spaces to _, lowercased>`.
const serverItemTestId = (acc: SavedAccount) =>
    `server_list.server_item.${(acc.displayName || acc.serverUrl).replace(/ /g, '_').toLocaleLowerCase()}`;

export default function ChooserView({onUseDifferent, redirectUrl}: {onUseDifferent: () => void; redirectUrl?: string}) {
    const list = useSavedAccounts();
    const originServer = getOriginServerUrl();
    const [busyId, setBusyId] = useState<string | null>(null);

    // linux ChooserPage#select_known_account: switch to the saved session, no sign-in.
    const onSelect = async (acc: SavedAccount) => {
        if (busyId) return;
        setBusyId(acc.serverUrl);
        try {
            await switchToServer(acc.serverUrl);
            if (redirectUrl) {
                navigateToPath(redirectUrl, undefined, true);
            } else {
                navigateToScreen(Screens.HOME, undefined, true);
            }
        } finally {
            setBusyId(null);
        }
    };

    const onRemove = (acc: SavedAccount) => {
        const message = `This will remove ${acc.displayName || acc.serverUrl} and delete its saved sign-in data from this device. Your account on the server will not be deleted.`;
        if (Platform.OS === 'web') {
            if (globalThis.confirm?.(message))
                void logout(acc.serverUrl, undefined, {removeServer: true, skipServerLogout: true});
            return;
        }
        Alert.alert('Remove Account?', message, [
            {text: 'Cancel', style: 'cancel'},
            {
                text: 'Remove',
                style: 'destructive',
                onPress: () => void logout(acc.serverUrl, undefined, {removeServer: true, skipServerLogout: true}),
            },
        ]);
    };

    return (
        <GtkBox className='flex-1 items-center justify-center px-6 py-6' testID='Chooser'>
            <AdwClamp maximumSize={420}>
                <GtkBox className='w-full items-center gap-6'>
                    <Image
                        source={require('../../../assets/plaat-fm/images/plaatfm-logo.png')}
                        style={{width: 220, height: 29}}
                        resizeMode='contain'
                    />

                    {list.length > 0 ? (
                        <GtkBox className='w-full gap-4'>
                            <GtkBox className='w-full overflow-hidden' testID='server_list'>
                                {list.map((acc) => (
                                    <AdwActionRow
                                        key={acc.serverUrl}
                                        testID={serverItemTestId(acc)}
                                        title={acc.displayName || acc.serverUrl}
                                        subtitle={originServer ? undefined : acc.serverUrl}
                                        onPress={() => onSelect(acc)}
                                        suffix={<GtkImage name='chevron-right' size={18} className='' />}
                                        trailingAction={
                                            <GtkButton
                                                accessibilityRole='button'
                                                accessibilityLabel='Remove account'
                                                testID={`${serverItemTestId(acc)}.remove.option`}
                                                onPress={() => onRemove(acc)}
                                                className='h-9 w-9 items-center justify-center'
                                            >
                                                <GtkImage name='trash-2' size={18} className='' />
                                            </GtkButton>
                                        }
                                    />
                                ))}
                            </GtkBox>

                            <GtkBox className='w-full overflow-hidden'>
                                <AdwButtonRow
                                    title='Sign into a different account'
                                    testID='Sign into a different account'
                                    onPress={onUseDifferent}
                                    suggested
                                />
                            </GtkBox>
                        </GtkBox>
                    ) : (
                        <GtkButton
                            accessibilityRole='button'
                            onPress={onUseDifferent}
                            className='h-10 items-center justify-center px-6'
                            testID='Sign in'
                            suggested
                        >
                            <GtkLabel className=''>Sign in</GtkLabel>
                        </GtkButton>
                    )}
                </GtkBox>
            </AdwClamp>
        </GtkBox>
    );
}
