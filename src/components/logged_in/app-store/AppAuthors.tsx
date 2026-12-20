/** Port of web-app-app-store/src/components/AppAuthors.vue. */
import {Linking} from 'react-native';
import type {App} from '@/components/logged_in/app-store/types';
import GtkBox from '@/components/adw/GtkBox';
import GtkLabel from '@/components/adw/GtkLabel';
import GtkButton from '@/components/adw/GtkButton';

function isValidUrl(url?: string) {
    if (!url) return true;
    try {
        new URL(url);
        return true;
    } catch {
        return false;
    }
}

export default function AppAuthors({app}: {app: App}) {
    const authors = app.authors.filter((author) => author.name && isValidUrl(author.url));

    return (
        <GtkBox>
            {authors.map((author) =>
                author.url ? (
                    <GtkButton key={author.name} onPress={() => Linking.openURL(author.url!)}>
                        <GtkLabel className=''>{author.name}</GtkLabel>
                    </GtkButton>
                ) : (
                    <GtkLabel key={author.name} className=''>
                        {author.name}
                    </GtkLabel>
                ),
            )}
        </GtkBox>
    );
}
