import {View} from 'react-native';
import AdwActionRow from '@plaatfm/ui/AdwActionRow';
import GtkImage from '@plaatfm/ui/GtkImage';
import GtkLabel from '@plaatfm/ui/GtkLabel';

import type {Label} from '@/client/tasks/types';

/** Label row (Planify Layouts/LabelRow): colour dot, title, optional task count and selected check. */
export function LabelRow({
    label,
    count,
    selected = false,
    onPress,
}: {
    label: Label;
    count?: number;
    selected?: boolean;
    onPress?: () => void;
}) {
    return (
        <AdwActionRow
            title={<GtkLabel>{label.title ?? ''}</GtkLabel>}
            subtitle={count !== undefined ? `${count} task${count === 1 ? '' : 's'}` : undefined}
            prefix={
                <View
                    style={{
                        width: 12,
                        height: 12,
                        borderRadius: 6,
                        backgroundColor: label.hex_color ? `#${label.hex_color}` : 'rgba(128,128,128,0.7)',
                    }}
                />
            }
            suffix={selected ? <GtkImage name='check' size={16} /> : undefined}
            onPress={onPress}
        />
    );
}
