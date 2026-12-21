import {forwardRef, useEffect, useRef} from 'react';
import {Platform, Pressable, type PressableProps, type View} from 'react-native';
import {button as buttonDef} from '@plaatfm/ui/gtk';
import {cn} from '@plaatfm/ui/cn';

export type GtkButtonVariant =
    | 'default'
    | 'flat'
    | 'plain'
    | 'raised'
    | 'suggested-action'
    | 'destructive-action'
    | 'osd'
    | 'opaque'
    | 'suggested'
    | 'destructive';
export type GtkButtonProps = PressableProps & {
    variant?: GtkButtonVariant;
    suggested?: boolean;
    destructive?: boolean;
    flat?: boolean;
    raised?: boolean;
    osd?: boolean;
    pill?: boolean;
    circular?: boolean;
    className?: string;
    /** Web only: fired on DOM double-click (fine-pointer activation). */
    onDoubleClick?: () => void;
};

export type {PressableProps};

const variantMap = {
    default: 'default',
    flat: 'flat',
    plain: 'plain',
    raised: 'raised',
    suggested: 'suggested-action',
    destructive: 'destructive-action',
    'suggested-action': 'suggested-action',
    'destructive-action': 'destructive-action',
    osd: 'osd',
    opaque: 'opaque',
} as const;

export {buttonDef as button};
const GtkButton = forwardRef<View, GtkButtonProps>(function GtkButton(
    {
        variant = 'flat',
        suggested,
        destructive,
        flat,
        raised,
        osd,
        pill,
        circular,
        className,
        disabled,
        onDoubleClick,
        ...props
    },
    ref,
) {
    const resolved = suggested
        ? 'suggested-action'
        : destructive
          ? 'destructive-action'
          : flat
            ? 'flat'
            : raised
              ? 'raised'
              : osd
                ? 'osd'
                : (variantMap[variant] ?? 'flat');
    // Web double-click: RN-Web's Pressable drops an `onDoubleClick` prop
    // before it reaches the DOM, so listen for the native `dblclick` event
    // on the host element instead. Native double-tap stays with the caller's
    // gesture handlers (this effect is web-only).
    const hostRef = useRef<HTMLElement | null>(null);
    const setRef = (node: View | null) => {
        hostRef.current = node as unknown as HTMLElement | null;
        if (typeof ref === 'function') {
            (ref as (instance: View | null) => void)(node);
        } else if (ref) {
            (ref as {current: View | null}).current = node;
        }
    };
    useEffect(() => {
        if (Platform.OS !== 'web' || !onDoubleClick) return;
        const el = hostRef.current;
        if (!el || typeof el.addEventListener !== 'function') return;
        const handler = () => onDoubleClick();
        el.addEventListener('dblclick', handler);
        return () => el.removeEventListener('dblclick', handler);
    }, [onDoubleClick]);
    return (
        <Pressable
            ref={setRef as never}
            disabled={disabled}
            className={cn(
                buttonDef({variant: resolved, pill, circular, state: disabled ? 'disabled' : undefined}),
                className,
            )}
            {...props}
        />
    );
});

export default GtkButton;
