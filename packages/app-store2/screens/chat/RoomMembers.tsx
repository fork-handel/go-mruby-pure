import {ScrollView} from 'react-native';
import AdwActionRow from '@plaatfm/ui/AdwActionRow';
import AdwClamp from '@plaatfm/ui/AdwClamp';
import AdwPreferencesGroup from '@plaatfm/ui/AdwPreferencesGroup';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import {useRoom} from 'react-native-matrix';

/** Room members (FluffyChat pages/chat_members): display name, user id, membership and power level per member. */
export function RoomMembers({roomId}: {roomId: string}) {
    const {members} = useRoom(roomId);

    return (
        <ScrollView className='flex-1 bg-window-bg-color' contentContainerClassName='items-center p-6'>
            <AdwClamp>
                <AdwPreferencesGroup title={`Members (${members.length})`}>
                    {members.map((member) => (
                        <AdwActionRow
                            key={member.userId}
                            title={<GtkLabel>{member.displayName}</GtkLabel>}
                            subtitle={`${member.userId} · ${member.membership} · power ${member.powerLevel}`}
                        />
                    ))}
                </AdwPreferencesGroup>
            </AdwClamp>
        </ScrollView>
    );
}
