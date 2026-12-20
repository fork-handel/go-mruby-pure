import * as SplashScreen from 'expo-splash-screen';
import {Image, Platform, StyleSheet, View} from 'react-native';
import AdwSpinner from '@/components/adw/AdwSpinner';
import {BRAND_RUST} from '@/constants';

/**
 * Shown by the root layout while `initialize()` runs.
 *
 * Native launch screens are static (mattermost-mobile's is two images), so the
 * spinner can only live in JS: this view repeats the native splash from
 * app.json (#1e1e20, the icon at 120pt) and adds the spinner under it, then
 * hides the native splash once it has drawn, so the swap is invisible.
 *
 * On web there is no native splash and public/index.html paints a bare
 * spinner into #root until the bundle boots; this view matches that, without
 * the icon, so the hand-over does not jump either.
 */
const SPLASH_BG = '#1e1e20';
const isWeb = Platform.OS === 'web';

export default function SplashView() {
    return (
        <View style={[styles.root, !isWeb && styles.nativeBg]} onLayout={() => SplashScreen.hideAsync()}>
            {!isWeb && (
                <Image
                    source={require('../../assets/brand/apple-touch-icon.png')}
                    style={styles.icon}
                    resizeMode='contain'
                />
            )}
            <AdwSpinner size='large' color={BRAND_RUST} accessibilityLabel='Loading' />
        </View>
    );
}

const styles = StyleSheet.create({
    root: {flex: 1, alignItems: 'center', justifyContent: 'center', gap: 24},
    nativeBg: {backgroundColor: SPLASH_BG},
    icon: {width: 120, height: 120},
});
