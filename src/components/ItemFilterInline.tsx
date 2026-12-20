import {cn} from '@/lib/cn';
import GtkBox from '@/components/adw/GtkBox';
import GtkLabel from '@/components/adw/GtkLabel';
import GtkButton from '@/components/adw/GtkButton';

export type InlineFilterOption = {name: string; label: string};

/**
 * ItemFilterInline.vue as Adwaita's `.linked` button group: one rounded
 * container clipping its children, the active segment filled. Used in the
 * header bar, so it matches GtkToggleButton's metrics.
 */
export default function ItemFilterInline({
    filterOptions,
    activeOption,
    onToggleFilter,
}: {
    filterOptions: InlineFilterOption[];
    activeOption: string;
    onToggleFilter: (option: InlineFilterOption) => void;
}) {
    return (
        <GtkBox className='h-8 flex-row overflow-hidden'>
            {filterOptions.map((option) => {
                const selected = activeOption === option.name;
                return (
                    <GtkButton
                        key={option.name}
                        accessibilityRole='button'
                        accessibilityState={{selected}}
                        onPress={() => onToggleFilter(option)}
                        data-selected={selected}
                        className={cn('h-8 justify-center px-3', '')}
                    >
                        <GtkLabel numberOfLines={1} data-selected={selected} className=''>
                            {option.label}
                        </GtkLabel>
                    </GtkButton>
                );
            })}
        </GtkBox>
    );
}
