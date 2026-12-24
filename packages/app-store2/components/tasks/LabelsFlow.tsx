import {View} from 'react-native';
import GtkLabel from '@plaatfm/ui/GtkLabel';

import type {Label} from '@/client/tasks/types';

/** Wrapping label chips with an overflow count (Planify Widgets/LabelsFlow): coloured by each label's hex_color. */
export function LabelsFlow({labels, max = 4}: {labels: Label[]; max?: number}) {
    const shown = labels.slice(0, max);
    const overflow = labels.length - shown.length;
    if (!labels.length) return null;
    return (
        <View className='flex-row flex-wrap gap-1'>
            {shown.map((label) => (
                <View
                    key={label.id}
                    className='rounded-full px-2 py-0.5'
                    style={label.hex_color ? {backgroundColor: `#${label.hex_color}`} : undefined}
                >
                    <GtkLabel>{label.title ?? ''}</GtkLabel>
                </View>
            ))}
            {overflow > 0 ? (
                <View className='rounded-full px-2 py-0.5'>
                    <GtkLabel dimmed>+{overflow} more</GtkLabel>
                </View>
            ) : null}
        </View>
    );
}
