import type {TextProps} from 'react-native';
import {Lucide} from '@react-native-vector-icons/lucide';
import {useCSSVariable, withUniwind} from 'uniwind';
import {cn} from '@plaatfm/ui/cn';
import {image} from '@plaatfm/ui/gtk';

/**
 * The package's own `LucideIconName` widens to `string` through its source
 * entry, so name it off the glyph map instead — a type-only import, so nothing
 * of the map is bundled, and every `name` in the app is checked at compile time.
 */
export type IconName = keyof typeof import('@react-native-vector-icons/lucide/glyphmaps/Lucide.json');

const UniwindIcon = withUniwind(Lucide);

export {image};
/**
 * Lucide stands in for web's remixicon set (@expo/vector-icons is deprecated,
 * see https://expo.dev/blog/moving-away-from-expo-vector-icons).
 *
 * Colour comes from `className` (`text-role-*`), exactly like the emoji `<Text>`
 * this replaces; with no colour class it falls back to the on-surface role
 * instead of the library's hard-coded black, which is unreadable in dark mode.
 */
export default function Icon({
    name,
    size = 16,
    className,
    ...rest
}: {
    name: IconName;
    /** Overridden by a `text-*` size in `className`, which lands later in the style array. */
    size?: number;
    className?: string;
} & TextProps) {
    const fallback = useCSSVariable('--color-window-fg-color');

    return (
        <UniwindIcon name={name} size={size} className={cn(image(), className)} color={fallback as string} {...rest} />
    );
}
