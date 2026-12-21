import {Slot} from 'expo-router';
import AppFloatingActionButton from '@/components/logged_in/shell/AppFloatingActionButton';
import GtkBox from '@plaatfm/ui/GtkBox';

export default function AdminSettingsLayout() {
    return (
        <GtkBox className='flex-1'>
            <GtkBox className='flex-1'>
                <Slot />
            </GtkBox>
            <AppFloatingActionButton />
        </GtkBox>
    );
}
