import {View} from 'react-native';
import GtkLabel from '@plaatfm/ui/GtkLabel';

/** Pinned messages — scaffold (FluffyChat: pages/chat/pinned_events + pages/chat_details). TODO: implement. */
export function PinnedEvents(_props: Record<string, unknown>) {
    return (
        <View>
            <GtkLabel>Pinned messages</GtkLabel>
        </View>
    );
}
