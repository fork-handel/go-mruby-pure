import '../global.css';
import {Slot} from 'expo-router';
import {View} from 'react-native';
import {GestureHandlerRootView} from 'react-native-gesture-handler';

/** Every app of this host is a route; each is served bare, the host app around it supplies the chrome. */
export default function Layout() {
    return (
        <GestureHandlerRootView style={{flex: 1}}>
            <View className='flex-1 bg-window-bg-color'>
                <Slot />
            </View>
        </GestureHandlerRootView>
    );
}
