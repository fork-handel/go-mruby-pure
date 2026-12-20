import {Linking} from 'react-native';
import GtkLabel from '@/components/adw/GtkLabel';
import GtkButton from '@/components/adw/GtkButton';

const FEEDBACK_URL = 'https://github.com/opencloud-eu/web/issues/new/choose';

/** Port of FeedbackLink.vue. */
export default function FeedbackLink({
    href = FEEDBACK_URL,
    description = 'Feedback',
}: {
    href?: string;
    description?: string;
}) {
    return (
        <GtkButton
            accessibilityRole='link'
            accessibilityLabel={description}
            onPress={() => void Linking.openURL(href)}
            className='hidden px-2 py-1 sm:flex'
        >
            <GtkLabel className=''>{description}</GtkLabel>
        </GtkButton>
    );
}
