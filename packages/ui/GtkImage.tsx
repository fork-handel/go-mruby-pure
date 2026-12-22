import type {TextProps} from 'react-native';
import {useCSSVariable, withUniwind} from 'uniwind';
import {cn} from '@plaatfm/ui/cn';
import {image} from '@plaatfm/ui/gtk';
import LucideIcon, {type LucideIconName} from '@plaatfm/ui/LucideIcon';

/** Every `name` in the app is checked at compile time against the generated glyph map. */
export type IconName = LucideIconName;

const UniwindIcon = withUniwind(LucideIcon);

export {image};
/**
 * Lucide (our own @plaat-fm/lucide-icons font, see LucideIcon) stands in for
 * web's remixicon set (@expo/vector-icons is deprecated,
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
