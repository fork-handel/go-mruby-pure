import {ScrollView} from 'react-native';
import {useRouter} from 'expo-router';
import AdwActionRow from '@plaatfm/ui/AdwActionRow';
import AdwClamp from '@plaatfm/ui/AdwClamp';
import AdwPreferencesGroup from '@plaatfm/ui/AdwPreferencesGroup';
import GtkButton from '@plaatfm/ui/GtkButton';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import {useRoomEncryption} from 'react-native-matrix/crypto';

/** Room encryption settings (FluffyChat pages/chat_encryption_settings): current state, with the enable confirm as a dialog route. */
export function RoomEncryption({roomId}: {roomId: string}) {
    const router = useRouter();
    const {isEncrypted, isCryptoEnabled} = useRoomEncryption(roomId);

    return (
        <ScrollView className='flex-1 bg-window-bg-color' contentContainerClassName='items-center p-6'>
            <AdwClamp>
                <AdwPreferencesGroup title='Encryption'>
                    <AdwActionRow title={<GtkLabel>Room encrypted</GtkLabel>} subtitle={isEncrypted ? 'Yes' : 'No'} />
                    <AdwActionRow
                        title={<GtkLabel>Crypto available</GtkLabel>}
                        subtitle={isCryptoEnabled ? 'Yes' : 'No'}
                    />
                    {!isEncrypted && isCryptoEnabled ? (
                        <AdwActionRow
                            title={<GtkLabel>Turn on encryption</GtkLabel>}
                            subtitle='This cannot be undone'
                            suffix={
                                <GtkButton
                                    variant='flat'
                                    accessibilityLabel='Encrypt room'
                                    onPress={() => router.push('/chat/encrypt-room' as never)}
                                >
                                    <GtkLabel>Encrypt</GtkLabel>
                                </GtkButton>
                            }
                        />
                    ) : null}
                </AdwPreferencesGroup>
            </AdwClamp>
        </ScrollView>
    );
}
