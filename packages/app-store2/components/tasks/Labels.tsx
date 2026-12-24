import {View} from 'react-native';
import AdwStatusPage from '@plaatfm/ui/AdwStatusPage';
import GtkLabel from '@plaatfm/ui/GtkLabel';

import type {Label} from '@/client/tasks/api';

/** The labels of this Vikunja, each in its own colour. */
export function Labels({labels}: {labels: Label[]}) {
    if (!labels.length) {
        return (
            <AdwStatusPage
                icon='tags'
                title='No labels'
                description='Nothing in this Vikunja has a label yet.'
                compact
            />
        );
    }

    return (
        <View className='flex-row flex-wrap gap-2'>
            {labels.map((label) => (
                <View
                    key={label.id}
                    className='rounded-full px-3 py-1'
                    style={label.hex_color ? {backgroundColor: `#${label.hex_color}`} : undefined}
                >
                    <GtkLabel>{label.title}</GtkLabel>
                </View>
            ))}
        </View>
    );
}
