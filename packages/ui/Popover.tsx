import {Portal} from '@rn-primitives/portal';
import {cn} from '@plaatfm/ui/cn';
import {useContext, useEffect, useId, useRef, useState, type ReactNode, type ComponentRef} from 'react';
import {Platform, Pressable, StyleSheet, useWindowDimensions} from 'react-native';
import GtkScrolledWindow from '@plaatfm/ui/GtkScrolledWindow';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkButton from '@plaatfm/ui/GtkButton';
import {popoverPanel} from '@plaatfm/ui/gtk';
import {PortalBridgeContext} from '@plaatfm/ui/PortalBridge';

export type Anchor = {x: number; y: number; width: number; height: number};

const GAP = 4;
const EDGE = 8;
const MIN_BELOW = 160;

function measureAnchor(node: ComponentRef<typeof GtkBox> | null, then: (anchor: Anchor) => void) {
    if (!node) return;
    const element = node as unknown as HTMLElement;
    if (Platform.OS === 'web' && typeof element.getBoundingClientRect === 'function') {
        const {left, top, width, height} = element.getBoundingClientRect();
        then({x: left, y: top, width, height});
        return;
    }
    node.measureInWindow((x, y, width, height) => then({x, y, width, height}));
}

export function useAnchor() {
    const ref = useRef<ComponentRef<typeof GtkBox>>(null);
    const [anchor, setAnchor] = useState<Anchor | null>(null);
    return {
        ref,
        anchor,
        open: () => measureAnchor(ref.current, setAnchor),
        close: () => setAnchor(null),
    };
}

export function PopoverPanel({
    anchor,
    onClose,
    width = 288,
    align = 'start',
    className,
    children,
}: {
    anchor: Anchor | null;
    onClose: () => void;
    width?: number;
    align?: 'start' | 'end';
    className?: string;
    children: ReactNode;
}) {
    const win = useWindowDimensions();
    const name = `popover-${useId()}`;
    const Bridge = useContext(PortalBridgeContext);

    useEffect(() => {
        if (Platform.OS !== 'web' || !anchor) return;
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [anchor, onClose]);

    if (!anchor) return null;

    const left = align === 'end' ? anchor.x + anchor.width - width : anchor.x;
    const below = anchor.y + anchor.height + GAP;
    const roomBelow = win.height - below - EDGE;
    const flip = roomBelow < MIN_BELOW && anchor.y - EDGE > roomBelow;

    const styles = popoverPanel();
    return (
        <Portal name={name} hostName='popover'>
            <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
            <Pressable
                onPress={(e) => e.stopPropagation()}
                style={{
                    position: 'absolute',
                    width,
                    left: Math.min(Math.max(left, EDGE), Math.max(EDGE, win.width - width - EDGE)),
                    ...(flip
                        ? {bottom: win.height - anchor.y + GAP, maxHeight: anchor.y - GAP - EDGE}
                        : {top: below, maxHeight: roomBelow}),
                }}
                className={cn(styles.root(), className)}
            >
                <GtkScrolledWindow>
                    <Bridge>{children}</Bridge>
                </GtkScrolledWindow>
            </Pressable>
        </Portal>
    );
}

export default function Popover({
    label,
    toggle,
    toggleClassName,
    toggleTestID,
    width,
    align = 'start',
    children,
}: {
    label: string;
    toggle: ReactNode;
    toggleTestID?: string;
    /** Sizes the toggle button; omit for the 34px square an icon wants. */
    toggleClassName?: string;
    width?: number;
    align?: 'start' | 'end';
    children: (close: () => void) => ReactNode;
}) {
    const ref = useRef<ComponentRef<typeof GtkBox>>(null);
    const [anchor, setAnchor] = useState<Anchor | null>(null);
    const close = () => setAnchor(null);

    return (
        <>
            <GtkBox ref={ref} collapsable={false}>
                <GtkButton
                    flat
                    testID={toggleTestID}
                    accessibilityRole='button'
                    accessibilityLabel={label}
                    onPress={() => (anchor ? close() : measureAnchor(ref.current, setAnchor))}
                    className={cn(
                        'items-center justify-center',
                        // An icon toggle is square; a toggle with a label sizes itself.
                        toggleClassName ?? 'h-[34px] w-[34px]',
                    )}
                >
                    {toggle}
                </GtkButton>
            </GtkBox>

            <PopoverPanel anchor={anchor} onClose={close} width={width} align={align}>
                {children(close)}
            </PopoverPanel>
        </>
    );
}
