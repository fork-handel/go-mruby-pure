import {Stack} from 'expo-router';

/** Dialog presentation layer: dialog routes render as transparent modals over the screen they were opened from. */
export default function DialogLayout() {
    return (
        <Stack
            screenOptions={{
                headerShown: false,
                presentation: 'transparentModal',
                animation: 'fade',
            }}
        />
    );
}
