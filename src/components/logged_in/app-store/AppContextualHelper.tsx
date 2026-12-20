/**
 * Port of web-app-app-store/src/components/AppContextualHelper.vue.
 *
 * oc-contextual-helper is a hover/click popover; react-native has no such
 * primitive, so this renders as an inline expandable hint instead.
 */
import {useState} from 'react';
import {Linking} from 'react-native';
import GtkBox from '@/components/adw/GtkBox';
import GtkLabel from '@/components/adw/GtkLabel';
import GtkButton from '@/components/adw/GtkButton';

const READ_MORE_LINK = 'https://docs.opencloud.eu/docs/admin/configuration/web-applications';

export default function AppContextualHelper() {
    const [expanded, setExpanded] = useState(false);

    return (
        <GtkBox>
            <GtkButton onPress={() => setExpanded((value) => !value)} accessibilityRole='button'>
                <GtkLabel className=''>How to install?</GtkLabel>
            </GtkButton>
            {expanded ? (
                <GtkBox className='mt-2 p-3'>
                    <GtkLabel className=''>
                        The App Store app lets you download apps as .zip files. Please follow the link below to learn
                        how to install these apps into your OpenCloud.
                    </GtkLabel>
                    <GtkButton onPress={() => Linking.openURL(READ_MORE_LINK)}>
                        <GtkLabel className='mt-2'>Read more</GtkLabel>
                    </GtkButton>
                </GtkBox>
            ) : null}
        </GtkBox>
    );
}
