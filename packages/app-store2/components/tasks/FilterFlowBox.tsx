import {View} from 'react-native';
import GtkButton from '@plaatfm/ui/GtkButton';
import GtkImage from '@plaatfm/ui/GtkImage';
import GtkLabel from '@plaatfm/ui/GtkLabel';

export type ActiveFilter = {id: string; label: string};

/** Active filter chips (Planify Widgets/FilterFlowBox + FilterFlowBoxChild): each removable, plus clear-all. */
export function FilterFlowBox({
    filters,
    onRemove,
    onClear,
}: {
    filters: ActiveFilter[];
    onRemove?: (id: string) => void;
    onClear?: () => void;
}) {
    if (!filters.length) return null;
    return (
        <View className='flex-row flex-wrap items-center gap-1'>
            {filters.map((filter) => (
                <View key={filter.id} className='flex-row items-center gap-1 rounded-full px-2 py-0.5'>
                    <GtkLabel>{filter.label}</GtkLabel>
                    <GtkButton
                        variant='flat'
                        accessibilityLabel={`Clear filter ${filter.label}`}
                        onPress={() => onRemove?.(filter.id)}
                    >
                        <GtkImage name='x' size={14} />
                    </GtkButton>
                </View>
            ))}
            {onClear ? (
                <GtkButton variant='flat' onPress={onClear}>
                    <GtkLabel>Clear all</GtkLabel>
                </GtkButton>
            ) : null}
        </View>
    );
}
