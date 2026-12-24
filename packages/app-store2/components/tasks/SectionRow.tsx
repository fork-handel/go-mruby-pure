import {View} from 'react-native';
import AdwActionRow from '@plaatfm/ui/AdwActionRow';
import GtkButton from '@plaatfm/ui/GtkButton';
import GtkImage from '@plaatfm/ui/GtkImage';
import GtkLabel from '@plaatfm/ui/GtkLabel';

/** A board section header (Planify Layouts/SectionRow): drag handle, title, task count, add button. */
export function SectionRow({title, count = 0, onAdd}: {title: string; count?: number; onAdd?: () => void}) {
    return (
        <AdwActionRow
            title={<GtkLabel>{title}</GtkLabel>}
            subtitle={count ? `${count} task${count === 1 ? '' : 's'}` : undefined}
            prefix={<GtkImage name='grip-vertical' size={16} />}
            suffix={
                onAdd ? (
                    <GtkButton variant='flat' accessibilityLabel={`Add task to ${title}`} onPress={onAdd}>
                        <GtkImage name='plus' size={16} />
                    </GtkButton>
                ) : (
                    <View />
                )
            }
        />
    );
}
