import React from 'react';
import {LayoutChangeEvent, View} from 'react-native';
import {useDebouncedCallback} from 'use-debounce';
import {isToday as isTodayFns, startOfToday} from 'date-fns';

// Import types
import {DateTime} from '@/types/timeline/types';

// Import helpers
import {
    DEBOUNCE_WAIT,
    DEBOUNCE_WAIT_MAX,
    getPositionX,
    ScrollBoxHandle,
    ScrollOffset,
    useIsomorphicLayoutEffect,
} from '@/utils/timeline';

interface useLayoutProps {
    height?: number;
    width?: number;
    hourWidth: number;
    sidebarWidth: number;
    startDate: DateTime;
    endDate: DateTime;
}

export function useLayout({height, width, startDate, endDate, hourWidth, sidebarWidth}: useLayoutProps) {
    const useIsomorphicEffect = useIsomorphicLayoutEffect();

    const containerRef = React.useRef<React.ComponentRef<typeof View>>(null);
    const scrollBoxRef = React.useRef<ScrollBoxHandle>(null);
    // The latest offset, before the debounce: what relative scrolling starts from.
    const offsetRef = React.useRef<ScrollOffset>({x: 0, y: 0});
    //-------- State --------
    const [scrollY, setScrollY] = React.useState<number>(0);
    const [scrollX, setScrollX] = React.useState<number>(0);
    const [layoutWidth, setLayoutWidth] = React.useState<number>(width as number);
    const [layoutHeight, setLayoutHeight] = React.useState<number>(height as number);
    const isToday = isTodayFns(new Date(startDate));

    // -------- Handlers --------
    const handleScrollDebounced = useDebouncedCallback(
        (value: ScrollOffset) => {
            setScrollY(value.y);
            setScrollX(value.x);
        },
        DEBOUNCE_WAIT,
        {maxWait: DEBOUNCE_WAIT_MAX},
    );

    const handleOnScroll = React.useCallback(
        (offset: ScrollOffset) => {
            offsetRef.current = offset;
            handleScrollDebounced(offset);
        },
        [handleScrollDebounced],
    );

    const handleOnLayout = React.useCallback(
        (e: LayoutChangeEvent) => {
            const {width: clientWidth, height: clientHeight} = e.nativeEvent.layout;
            if (!width) setLayoutWidth(clientWidth);
            if (!height) setLayoutHeight(clientHeight);
        },
        [width, height],
    );

    const handleOnScrollToNow = React.useCallback(() => {
        if (scrollBoxRef?.current && isToday) {
            const clientWidth = (width ?? layoutWidth) as number;

            const newDate = new Date();
            const scrollPosition = getPositionX(startOfToday(), newDate, startDate, endDate, hourWidth);
            const scrollNow = scrollPosition - clientWidth / 2 + sidebarWidth;
            scrollBoxRef.current.scrollTo({x: scrollNow, animated: false});
        }
    }, [isToday, startDate, endDate, width, layoutWidth, sidebarWidth, hourWidth]);

    const handleOnScrollTop = React.useCallback(
        (value: number = hourWidth) => {
            scrollBoxRef.current?.scrollTo({y: offsetRef.current.y + value});
        },
        [hourWidth],
    );

    const handleOnScrollRight = React.useCallback(
        (value: number = hourWidth) => {
            scrollBoxRef.current?.scrollTo({x: offsetRef.current.x + value});
        },
        [hourWidth],
    );

    const handleOnScrollLeft = React.useCallback(
        (value: number = hourWidth) => {
            scrollBoxRef.current?.scrollTo({x: offsetRef.current.x - value});
        },
        [hourWidth],
    );

    // -------- Efffects --------
    useIsomorphicEffect(() => {
        if (scrollBoxRef?.current && isToday) {
            handleOnScrollToNow();
        }
    }, [height, width, startDate, isToday, handleOnScrollToNow]);

    return {
        containerRef,
        scrollBoxRef,
        scrollX,
        scrollY,
        layoutWidth,
        layoutHeight,
        onLayout: handleOnLayout,
        onScroll: handleOnScroll,
        onScrollToNow: handleOnScrollToNow,
        onScrollTop: handleOnScrollTop,
        onScrollLeft: handleOnScrollLeft,
        onScrollRight: handleOnScrollRight,
    };
}
