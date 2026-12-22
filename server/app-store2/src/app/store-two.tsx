import { Text, View } from 'react-native';

import { Gate } from '../wopi/Frame';

export default function StoreTwo() {
  return (
    <Gate>
      <View style={{ padding: 24 }}>
        <Text style={{ fontSize: 28, fontWeight: 'bold', marginBottom: 8 }}>StoreTwo</Text>
        <Text>A regular app (store-two).</Text>
      </View>
    </Gate>
  );
}
