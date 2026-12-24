import '../global.css';
import { Slot } from 'expo-router';
import { View } from 'react-native';

/** Every app of this host is a route; each is served bare, the host app around it supplies the chrome. */
export default function Layout() {
  return (
    <View className='flex-1 bg-window-bg-color'>
      <Slot />
    </View>
  );
}
