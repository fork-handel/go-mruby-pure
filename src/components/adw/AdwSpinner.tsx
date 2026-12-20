import {ActivityIndicator, type ActivityIndicatorProps} from 'react-native';
import {useCSSVariable} from 'uniwind';
import {spinner} from '@/components/adw/gtk';

/**
 * AdwSpinner - Adwaita accent spinner.
 *
 * RN adaptation: uses ActivityIndicator; Adwaita defaults to a larger visible spinner.
 */
export type AdwSpinnerProps = ActivityIndicatorProps;

export {spinner};
export default function AdwSpinner({size = 'large', color, ...rest}: AdwSpinnerProps) {
    const accent = useCSSVariable('--color-primary');
    return <ActivityIndicator size={size} color={color ?? (accent as string)} {...rest} />;
}
