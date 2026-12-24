import {Pressable, View} from 'react-native';
import AdwActionRow from '@plaatfm/ui/AdwActionRow';
import GtkLabel from '@plaatfm/ui/GtkLabel';

const SWATCHES = ['', 'd9534f', 'f0ad4e', '5cb85c', '5bc0de', '337ab7', '9b59b6', '95a5a6'];

/** Colour choice row (Planify Widgets/ColorPickerRow): a label plus hex swatches, '' clears. */
export function ColorPickerRow({
    label = 'Colour',
    value = '',
    onSelect,
}: {
    label?: string;
    value?: string;
    onSelect?: (hexColor: string) => void;
}) {
    return (
        <AdwActionRow
            title={<GtkLabel>{label}</GtkLabel>}
            suffix={
                <View className='flex-row items-center gap-1'>
                    {SWATCHES.map((hex) => (
                        <Pressable
                            key={hex || 'none'}
                            accessibilityRole='button'
                            accessibilityLabel={hex ? `Colour ${hex}` : 'No colour'}
                            onPress={() => onSelect?.(hex)}
                            style={{
                                width: 18,
                                height: 18,
                                borderRadius: 9,
                                backgroundColor: hex ? `#${hex}` : 'transparent',
                                borderWidth: 1,
                                borderColor: value === hex ? '#ffffff' : 'rgba(128,128,128,0.6)',
                            }}
                        />
                    ))}
                </View>
            }
        />
    );
}
