import {router} from 'expo-router';

import {RoomsScreen} from '@/screens/chat/RoomsScreen';

export default function ChatIndexRoute() {
    return (
        <RoomsScreen
            onSelectRoom={(room) => router.push(`/chat/${room.id}` as never)}
            onSignOut={() => router.push('/chat/sign-out' as never)}
        />
    );
}
