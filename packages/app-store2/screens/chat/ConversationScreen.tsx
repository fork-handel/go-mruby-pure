import {useState} from 'react';
import {View} from 'react-native';
import AdwAlertDialog from '@plaatfm/ui/AdwAlertDialog';
import GtkButton from '@plaatfm/ui/GtkButton';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import {ChatScreen, useRoom} from 'react-native-matrix';
import {useRoomEncryption} from 'react-native-matrix/crypto';

interface ConversationScreenProps {
    roomId: string;
    onBack: () => void;
}

/** One room: the library supplies history, day separators, reactions, typing indicator and composer. Long-press a message to reply. */
export function ConversationScreen({roomId, onBack}: ConversationScreenProps) {
    const {room: summary, members} = useRoom(roomId);
    const {isEncrypted, isCryptoEnabled, enable} = useRoomEncryption(roomId);
    const [confirming, setConfirming] = useState(false);
    const [failure, setFailure] = useState('');

    const respond = (id: string) => {
        setConfirming(false);
        if (id !== 'encrypt') return;
        enable().catch((e: unknown) => setFailure(String(e)));
    };

    return (
        <View className='flex-1 bg-window-bg-color'>
            <View className='flex-row items-center gap-3 p-3'>
                <GtkButton onPress={onBack}>
                    <GtkLabel>Back</GtkLabel>
                </GtkButton>
                <View className='flex-1'>
                    <GtkLabel>{summary?.name ?? roomId}</GtkLabel>
                    <GtkLabel>
                        {members.length} member{members.length === 1 ? '' : 's'}
                        {isEncrypted ? ' · encrypted' : ''}
                    </GtkLabel>
                </View>
                {!isEncrypted && isCryptoEnabled ? (
                    <GtkButton onPress={() => setConfirming(true)}>
                        <GtkLabel>Encrypt</GtkLabel>
                    </GtkButton>
                ) : null}
            </View>

            {failure ? <GtkLabel>Could not encrypt: {failure}</GtkLabel> : null}

            <ChatScreen roomId={roomId} />

            {confirming ? (
                <AdwAlertDialog
                    heading='Encrypt this room?'
                    body='This cannot be undone. The Matrix specification has no way to turn encryption back off.'
                    responses={[
                        {id: 'cancel', label: 'Cancel'},
                        {id: 'encrypt', label: 'Encrypt', appearance: 'destructive'},
                    ]}
                    closeResponse='cancel'
                    onResponse={respond}
                />
            ) : null}
        </View>
    );
}
