import {ScrollView, View} from 'react-native';
import AdwClamp from '@plaatfm/ui/AdwClamp';
import AdwPreferencesGroup from '@plaatfm/ui/AdwPreferencesGroup';
import GtkButton from '@plaatfm/ui/GtkButton';
import GtkEntry from '@plaatfm/ui/GtkEntry';
import GtkLabel from '@plaatfm/ui/GtkLabel';

import {TodoRow} from '@/components/todo/TodoRow';
import {useTodos} from '@/hooks/todo/useTodos';

/** Todo: a list kept in the browser. */
export function Todos() {
    const {items, draft, setDraft, add, toggle, remove} = useTodos();

    return (
        <ScrollView className='flex-1 bg-window-bg-color' contentContainerClassName='items-center p-6'>
            <AdwClamp>
                <View className='mb-4 flex-row gap-2'>
                    <GtkEntry
                        className='flex-1'
                        value={draft}
                        onChangeText={setDraft}
                        onSubmitEditing={add}
                        placeholder='What needs doing?'
                        accessibilityLabel='New item'
                    />
                    <GtkButton variant='suggested-action' onPress={add}>
                        <GtkLabel>Add</GtkLabel>
                    </GtkButton>
                </View>
                <AdwPreferencesGroup title='Todo'>
                    {items.map((item, index) => (
                        <TodoRow
                            key={index}
                            item={item}
                            onToggle={() => toggle(index)}
                            onRemove={() => remove(index)}
                        />
                    ))}
                </AdwPreferencesGroup>
            </AdwClamp>
        </ScrollView>
    );
}
