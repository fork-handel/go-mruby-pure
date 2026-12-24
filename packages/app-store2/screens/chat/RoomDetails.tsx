import {ScrollView} from 'react-native';
import {useRouter} from 'expo-router';
import AdwActionRow from '@plaatfm/ui/AdwActionRow';
import AdwClamp from '@plaatfm/ui/AdwClamp';
import AdwPreferencesGroup from '@plaatfm/ui/AdwPreferencesGroup';
import GtkButton from '@plaatfm/ui/GtkButton';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import {useRoom} from 'react-native-matrix';
import {useRoomEncryption} from 'react-native-matrix/crypto';

/** Room details (FluffyChat pages/chat_details): identity rows plus invite/leave actions into the dialog routes. */
export function RoomDetails({roomId}: {roomId: string}) {
    const router = useRouter();
    const {room, members} = useRoom(roomId);
    const {isEncrypted} = useRoomEncryption(roomId);

    return (
        <ScrollView className='flex-1 bg-window-bg-color' contentContainerClassName='items-center p-6'>
            <AdwClamp>
                <AdwPreferencesGroup title={room?.name || roomId}>
                    <AdwActionRow title={<GtkLabel>Room ID</GtkLabel>} subtitle={roomId} />
                    <AdwActionRow title={<GtkLabel>Members</GtkLabel>} subtitle={`${members.length}`} />
                    <AdwActionRow title={<GtkLabel>Membership</GtkLabel>} subtitle={room?.membership ?? '…'} />
                    <AdwActionRow title={<GtkLabel>Encrypted</GtkLabel>} subtitle={isEncrypted ? 'Yes' : 'No'} />
                </AdwPreferencesGroup>
                <AdwPreferencesGroup title='Actions'>
                    <AdwActionRow
                        title={<GtkLabel>Invite member</GtkLabel>}
                        suffix={
                            <GtkButton
                                variant='flat'
                                accessibilityLabel='Invite member'
                                onPress={() => router.push('/chat/invite-member' as never)}
                            >
                                <GtkLabel>Invite</GtkLabel>
                            </GtkButton>
                        }
                    />
                    <AdwActionRow
                        title={<GtkLabel>Leave room</GtkLabel>}
                        suffix={
                            <GtkButton
                                variant='flat'
                                accessibilityLabel='Leave room'
                                onPress={() => router.push('/chat/leave-room' as never)}
                            >
                                <GtkLabel>Leave</GtkLabel>
                            </GtkButton>
                        }
                    />
                </AdwPreferencesGroup>
            </AdwClamp>
        </ScrollView>
    );
}
