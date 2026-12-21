import {useCallback, useEffect, useRef} from 'react';
import {FlashList, type FlashListRef, type ListRenderItemInfo} from '@shopify/flash-list';
import type {MediaFile} from '@plaatfm/extension-system';
import FilmstripItem, {CELL_HEIGHT} from '@/components/logged_in/preview/FilmstripItem';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkButton from '@plaatfm/ui/GtkButton';
import GtkImage from '@plaatfm/ui/GtkImage';
import {cn} from '@plaatfm/ui/cn';

/**
 * Next and previous across the folder, with the sequence itself shown. The
 * utility pane cannot carry this -- it holds what a file *is*, not where it
 * sits -- so the strip is the content pane's bottom bar.
 *
 * Replaces web-app-preview's PhotoRoll.vue column: same thumbnails off
 * webdav.source(), laid along the bottom instead of down the side.
 */
export default function Filmstrip({
    driveId,
    activeIndex,
    items,
    onSelect,
}: {
    driveId: string;
    activeIndex: number;
    items: MediaFile[];
    onSelect: (index: number) => void;
}) {
    const listRef = useRef<FlashListRef<MediaFile>>(null);

    useEffect(() => {
        if (activeIndex < 0 || activeIndex >= items.length) return;
        listRef.current?.scrollToIndex({index: activeIndex, animated: true, viewPosition: 0.5});
    }, [activeIndex, items.length]);

    // FlashList v2 re-renders children when these props change identity, so keep
    // them stable between the parent's renders.
    const renderItem = useCallback(
        ({item, index}: ListRenderItemInfo<MediaFile>) => (
            <GtkBox>
                <FilmstripItem
                    driveId={driveId}
                    item={item}
                    isActive={index === activeIndex}
                    onSelect={() => onSelect(index)}
                />
            </GtkBox>
        ),
        [activeIndex, driveId, onSelect],
    );
    const keyExtractor = useCallback((item: MediaFile) => item.id, []);

    if (items.length < 2) return null;

    return (
        <GtkBox style={{height: CELL_HEIGHT + 12}} className='shrink-0 flex-row items-center gap-1 border-t px-3'>
            <Step
                label='Previous file'
                icon='chevron-left'
                disabled={activeIndex <= 0}
                onPress={() => onSelect(activeIndex - 1)}
            />
            <GtkBox className='min-w-0 flex-1'>
                <FlashList
                    ref={listRef}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    data={items}
                    extraData={activeIndex}
                    keyExtractor={keyExtractor}
                    renderItem={renderItem}
                />
            </GtkBox>
            <Step
                label='Next file'
                icon='chevron-right'
                disabled={activeIndex >= items.length - 1}
                onPress={() => onSelect(activeIndex + 1)}
            />
        </GtkBox>
    );
}

function Step({
    label,
    icon,
    disabled,
    onPress,
}: {
    label: string;
    icon: 'chevron-left' | 'chevron-right';
    disabled: boolean;
    onPress: () => void;
}) {
    return (
        <GtkButton
            accessibilityRole='button'
            accessibilityLabel={label}
            disabled={disabled}
            onPress={onPress}
            className={cn('size-[34px] shrink-0 items-center justify-center', '')}
        >
            <GtkImage name={icon} size={16} className='' />
        </GtkButton>
    );
}
