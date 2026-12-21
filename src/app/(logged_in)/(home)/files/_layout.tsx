import {Slot} from 'expo-router';
import GtkBox from '@plaatfm/ui/GtkBox';

const APPID = 'files';

export default function FilesLayout() {
    return (
        <GtkBox className='flex-1'>
            <GtkBox className='flex-1'>
                <Slot />
            </GtkBox>
        </GtkBox>
    );
}
