import {useRef, useState, type ReactNode, type ComponentRef} from 'react';
import {type NativeScrollEvent, type NativeSyntheticEvent} from 'react-native';
import GtkButton from '@/components/adw/GtkButton';
import GtkLabel from '@/components/adw/GtkLabel';
import GtkImage, {type IconName} from '@/components/adw/GtkImage';
import GtkBox from '@/components/adw/GtkBox';
import GtkScrolledWindow from '@/components/adw/GtkScrolledWindow';
import {cn} from '@/lib/cn';
import {pathBar} from '@/components/adw/gtk';

export type PathSegment = {key: string; label: string; type?: PathSegmentType};

/**
 * nautilus-pathbar.c's ButtonType. Everything but `normal` is a root: it draws
 * an icon beside its label and takes no leading separator.
 */
export type PathSegmentType =
    | 'normal'
    | 'root'
    | 'home'
    | 'starred'
    | 'recent'
    | 'mount'
    | 'trash'
    | 'network'
    | 'computer';

export {pathBar};

/** Segment icons (UI icons use GtkImage/Lucide, not Papirus file icons). */
const ICONS: Partial<Record<PathSegmentType, IconName>> = {
    root: 'hard-drive',
    home: 'house',
    starred: 'star',
    recent: 'clock',
    mount: 'hard-drive',
    trash: 'trash-2',
    network: 'network',
    computer: 'monitor',
};

/**
 * NAUTILUS_PATH_BAR_BUTTON_ELLIPSIZE_MINIMUM_CHARS, and the x4 the current
 * folder gets. A label under 1.5x its minimum is not ellipsized at all, so a
 * short name reserves no width it will not use.
 */
const MIN_CHARS = 7;
const CHAR_PX = 7.5;

/**
 * nautilus-pathbar.c. A GtkBox holding a GtkScrolledWindow of one GtkButton per
 * path element, with the current folder's GtkMenuButton outside the scroller so
 * it never scrolls away.
 *
 * A deep path scrolls rather than collapsing -- Nautilus has no overflow menu --
 * and the scroller is pinned to its end so the current folder is always shown.
 */
export default function NautilusPathBar({
    segments,
    onNavigate,
    onEditLocation,
    onCurrentFolderMenu,
    currentFolderMenu,
    className,
}: {
    segments: PathSegment[];
    onNavigate?: (key: string) => void;
    /** The current folder's button is `toolbar.edit-location`, not a navigation. */
    onEditLocation?: () => void;
    onCurrentFolderMenu?: () => void;
    /** The popover the menu button opens, which the caller owns. */
    currentFolderMenu?: ReactNode;
    className?: string;
}) {
    const scroller = useRef<ComponentRef<typeof GtkScrolledWindow>>(null);
    const [undershoot, setUndershoot] = useState({left: false, right: false});
    const last = segments.length - 1;
    const styles = pathBar();

    return (
        <GtkBox className={cn(styles.root(), className)}>
            <GtkBox className={styles.scrollerWrap()}>
                <GtkScrolledWindow
                    ref={scroller}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    scrollEventThrottle={16}
                    onScroll={({nativeEvent}: NativeSyntheticEvent<NativeScrollEvent>) => {
                        const left = nativeEvent.contentOffset.x > 1;
                        const right =
                            nativeEvent.contentOffset.x + nativeEvent.layoutMeasurement.width <
                            nativeEvent.contentSize.width - 1;

                        // Returning the same state is how React bails out of the render:
                        // a fresh object here re-renders the bar on every scroll frame,
                        // and scrollToEnd below emits those frames itself.
                        setUndershoot((prev) => (prev.left === left && prev.right === right ? prev : {left, right}));
                    }}
                    // on_adjustment_changed(): scroll to the end to reveal the current folder.
                    onContentSizeChange={() => scroller.current?.scrollToEnd({animated: false})}
                    contentContainerClassName='min-w-full flex-row items-center'
                >
                    {segments.map((segment, i) => {
                        const type = segment.type ?? (i === 0 ? 'root' : 'normal');
                        const current = i === last;
                        const Icon = ICONS[type];
                        const long = segment.label.length > MIN_CHARS * (current ? 4 : 1) * 1.5;
                        const segmentStyles = pathBar({normal: type === 'normal', current});

                        return (
                            <GtkBox key={segment.key} className={segmentStyles.segment()}>
                                {type === 'normal' ? <GtkLabel className={styles.separator()}>/</GtkLabel> : null}
                                <GtkButton
                                    accessibilityRole='button'
                                    onPress={() => (current ? onEditLocation?.() : onNavigate?.(segment.key))}
                                    // .nautilus-path-button has no background unless hovered, and
                                    // the current folder never gets one.
                                    className={segmentStyles.button()}
                                >
                                    {Icon ? <GtkImage name={Icon} size={16} /> : null}
                                    <GtkLabel
                                        testID={current && type === 'normal' ? segment.label : undefined}
                                        numberOfLines={1}
                                        ellipsizeMode={long ? 'middle' : 'tail'}
                                        style={long ? {minWidth: MIN_CHARS * CHAR_PX} : undefined}
                                        // Bold throughout; `dimmed` is what marks the non-current ones.
                                        className={segmentStyles.label()}
                                    >
                                        {segment.label}
                                    </GtkLabel>
                                </GtkButton>
                            </GtkBox>
                        );
                    })}
                </GtkScrolledWindow>

                {undershoot.left ? <GtkBox className={pathBar({side: 'left'}).undershoot()} /> : null}
                {undershoot.right ? <GtkBox className={pathBar({side: 'right'}).undershoot()} /> : null}
            </GtkBox>

            {/* Always present, as nautilus_path_bar_init() appends it unconditionally. */}
            <GtkButton
                accessibilityRole='button'
                accessibilityLabel='Current Folder Menu'
                onPress={onCurrentFolderMenu}
                className={styles.menuButton()}
            >
                <GtkImage name='ellipsis' size={16} />
            </GtkButton>
            {currentFolderMenu}
        </GtkBox>
    );
}
