/** Port of web-app-app-store/src/components/AppResources.vue. */
import {Linking} from 'react-native';
import type {App} from '@/components/logged_in/app-store/types';
import GtkBox from '@/components/adw/GtkBox';
import GtkLabel from '@/components/adw/GtkLabel';
import GtkButton from '@/components/adw/GtkButton';

function isValidUrl(url: string) {
    try {
        new URL(url);
        return true;
    } catch {
        return false;
    }
}

export default function AppResources({app}: {app: App}) {
    const resources = app.resources.filter((resource) => resource.url && resource.label && isValidUrl(resource.url));

    return (
        <GtkBox>
            {resources.map((resource) => (
                <GtkButton
                    key={resource.label}
                    onPress={() => Linking.openURL(resource.url)}
                    className='flex-row items-center py-1'
                >
                    <GtkLabel className=''>{resource.label}</GtkLabel>
                </GtkButton>
            ))}
        </GtkBox>
    );
}
