import {Stack} from 'expo-router';

/**
 * Dialog presentation layer. Dialog routes render as transparent modals over
 * the current screen, keeping the previous route visible behind them.
 */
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
