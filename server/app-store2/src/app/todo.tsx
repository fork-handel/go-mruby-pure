import { useEffect, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { Gate } from '../wopi/Frame';

type Item = { text: string; done: boolean };

const KEY = 'todo:items';

function load(): Item[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]');
  } catch {
    return [];
  }
}

export default function Todo() {
  return (
    <Gate>
      <Items />
    </Gate>
  );
}

function Items() {
  const [items, setItems] = useState<Item[]>([]);
  const [draft, setDraft] = useState('');

  useEffect(() => setItems(load()), []);

  const update = (next: Item[]) => {
    setItems(next);
    localStorage.setItem(KEY, JSON.stringify(next));
  };

  const add = () => {
    const text = draft.trim();
    if (!text) return;
    update([...items, { text, done: false }]);
    setDraft('');
  };

  return (
    <View style={{ maxWidth: 480, width: '100%', alignSelf: 'center', padding: 24 }}>
      <Text style={{ color: '#eee', fontSize: 28, fontWeight: 'bold', marginBottom: 16 }}>Todo</Text>
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16 }}>
        <TextInput
          value={draft}
          onChangeText={setDraft}
          onSubmitEditing={add}
          placeholder="What needs doing?"
          accessibilityLabel="New item"
          style={{ flex: 1, padding: 8, borderWidth: 1, borderColor: '#444', borderRadius: 4, color: '#eee' }}
        />
        <Pressable onPress={add} style={{ backgroundColor: '#4f8cff', borderRadius: 4, paddingHorizontal: 12, justifyContent: 'center' }}>
          <Text style={{ color: '#fff' }}>Add</Text>
        </Pressable>
      </View>
      {items.map((item, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: 8, alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#333' }}>
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: item.done }}
            onPress={() => update(items.map((it, j) => (j === i ? { ...it, done: !it.done } : it)))}
          >
            <Text style={{ color: '#eee' }}>{item.done ? '☑' : '☐'}</Text>
          </Pressable>
          <Text style={{ flex: 1, color: '#eee', textDecorationLine: item.done ? 'line-through' : 'none', opacity: item.done ? 0.5 : 1 }}>
            {item.text}
          </Text>
          <Pressable accessibilityLabel={`Remove ${item.text}`} onPress={() => update(items.filter((_, j) => j !== i))}>
            <Text style={{ color: '#aaa' }}>✕</Text>
          </Pressable>
        </View>
      ))}
    </View>
  );
}
