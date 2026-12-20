/** Port of web-app-app-store/src/components/AppTags.vue. */
import type {App} from '@/components/logged_in/app-store/types';
import GtkBox from '@/components/adw/GtkBox';
import GtkLabel from '@/components/adw/GtkLabel';
import GtkButton from '@/components/adw/GtkButton';

export default function AppTags({app, onTagPress}: {app: App; onTagPress?: (tag: string) => void}) {
    return (
        <GtkBox className='flex-row flex-wrap gap-1'>
            {app.tags.map((tag) => (
                <GtkButton key={`app-tag-${app.id}-${tag}`} onPress={() => onTagPress?.(tag)} className='px-2 py-0.5'>
                    <GtkLabel className=''>{tag}</GtkLabel>
                </GtkButton>
            ))}
        </GtkBox>
    );
}
