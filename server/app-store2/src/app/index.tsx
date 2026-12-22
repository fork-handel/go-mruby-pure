import { Link } from 'expo-router';
import { Text, View } from 'react-native';

import config from '../../public/config.json';

/** The host's own landing page: its apps, each at its own endpoint. */
export default function Index() {
  return (
    <View style={{ padding: 24, gap: 8 }}>
      <Text style={{ color: '#eee', fontSize: 24 }}>StoreTwo</Text>
      {config.apps.map(({ appInfo }) => (
        <Link key={appInfo.id} href={`/${appInfo.id}`} style={{ color: '#4f8cff' }}>
          {appInfo.name}
        </Link>
      ))}
    </View>
  );
}
