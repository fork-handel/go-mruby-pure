import {Text, type TextProps} from 'react-native';
import {label as labelDef} from '@plaatfm/ui/gtk';
import {cn} from '@plaatfm/ui/cn';

export type GtkLabelVariant = NonNullable<Parameters<typeof labelDef>[0]>['variant'] | 'dim-label';
export type GtkLabelColor = NonNullable<Parameters<typeof labelDef>[0]>['color'];

export {labelDef as label};
export default function GtkLabel({
    variant = 'body',
    color,
    numeric = false,
    dimmed = false,
    className,
    children,
    selectable = false,
    ...rest
}: {variant?: GtkLabelVariant; color?: GtkLabelColor; numeric?: boolean; dimmed?: boolean} & TextProps) {
    const mappedVariant = variant === 'dim-label' ? 'dim-label' : variant;
    return (
        <Text
            selectable={selectable}
            className={cn(labelDef({variant: mappedVariant, color, numeric, dimmed}), className)}
            {...rest}
        >
            {children}
        </Text>
    );
}
