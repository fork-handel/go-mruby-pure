import {View} from 'react-native';
import GtkButton from '@plaatfm/ui/GtkButton';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import {RoomList, useMatrix} from 'react-native-matrix';
import type {RoomSummary} from 'react-native-matrix';

interface RoomsScreenProps {
    onSelectRoom: (room: RoomSummary) => void;
    onSignOut: () => void;
}

/** The conversations of the signed-in account; invites are pinned to the top and can be accepted inline. */
export function RoomsScreen({onSelectRoom, onSignOut}: RoomsScreenProps) {
    const {status, userId} = useMatrix();

    return (
        <View className='flex-1 bg-window-bg-color'>
            <View className='flex-row items-center justify-between gap-3 p-3'>
                <GtkLabel>
                    {userId} · {status.syncState}
                    {status.totalUnread > 0 ? ` · ${status.totalUnread} unread` : ''}
                    {status.isCryptoEnabled ? ' · encrypted' : ''}
                </GtkLabel>
                <GtkButton onPress={onSignOut}>
                    <GtkLabel>Close</GtkLabel>
                </GtkButton>
            </View>
            <RoomList onSelectRoom={onSelectRoom} />
        </View>
    );
}
