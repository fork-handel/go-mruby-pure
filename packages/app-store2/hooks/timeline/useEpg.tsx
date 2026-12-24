import React from 'react';
import {startOfToday} from 'date-fns';

// Import interfaces
import {Channel, Program, Theme} from '@/types/timeline/interfaces';

// Import types
import {BaseTimeFormat, DateTime, Position} from '@/types/timeline/types';

// Import helpers
import {DAY_WIDTH, getDayWidthResources, getTimeRangeDates, ITEM_HEIGHT, ITEM_OVERSCAN} from '@/utils/timeline';

// Import theme
import {theme as defaultTheme} from '@/lib/timeline/theme';

// Import helpers
import {
    formatTime,
    getConvertedChannels,
    getConvertedPrograms,
    getItemVisibility,
    getSidebarItemVisibility,
    SIDEBAR_WIDTH,
} from '@/utils/timeline';

// Import components
import {useLayout} from './useLayout';

interface useEpgProps {
    channels: Channel[];
    epg: Program[];
    width?: number;
    height?: number;
    startDate?: DateTime;
    endDate?: DateTime;
    isBaseTimeFormat?: BaseTimeFormat;
    isSidebar?: boolean;
    isTimeline?: boolean;
    isRTL?: boolean;
    isLine?: boolean;
    theme?: Theme;
    dayWidth?: number;
    sidebarWidth?: number;
    itemHeight?: number;
    itemOverscan?: number;
}

const defaultStartDateTime = formatTime(startOfToday());

export function useEpg({
    channels: channelsEpg,
    epg,
    startDate: startDateInput = defaultStartDateTime,
    endDate: endDateInput = '',
    isRTL = false,
    isBaseTimeFormat = false,
    isSidebar = true,
    isTimeline = true,
    isLine = true,
    theme: customTheme,
    dayWidth: customDayWidth = DAY_WIDTH,
    sidebarWidth = SIDEBAR_WIDTH,
    itemHeight = ITEM_HEIGHT,
    itemOverscan = ITEM_OVERSCAN,
    width,
    height,
}: useEpgProps) {
    // Get converted start and end dates
    const {startDate, endDate} = getTimeRangeDates(startDateInput, endDateInput);

    // Get day and hour width of the day
    const {hourWidth, dayWidth, ...dayWidthResourcesProps} = React.useMemo(
        () => getDayWidthResources({dayWidth: customDayWidth, startDate, endDate}),
        [customDayWidth, startDate, endDate],
    );

    // -------- Effects --------
    const {containerRef, scrollBoxRef, ...layoutProps} = useLayout({
        startDate,
        endDate,
        sidebarWidth,
        width,
        height,
        hourWidth,
    });

    const {scrollX, scrollY, layoutWidth, layoutHeight} = layoutProps;
    const {onLayout, onScroll, onScrollToNow, onScrollTop, onScrollLeft, onScrollRight} = layoutProps;

    //-------- Variables --------
    const channels = React.useMemo(() => getConvertedChannels(channelsEpg, itemHeight), [channelsEpg, itemHeight]);

    const startDateTime = formatTime(startDate);
    const endDateTime = formatTime(endDate);
    const programs = React.useMemo(
        () =>
            getConvertedPrograms({
                data: epg,
                channels,
                startDate: startDateTime,
                endDate: endDateTime,
                itemHeight,
                hourWidth,
            }),
        [epg, channels, startDateTime, endDateTime, itemHeight, hourWidth],
    );

    const theme: Theme = customTheme || defaultTheme;

    // -------- Handlers --------
    const isProgramVisible = React.useCallback(
        (position: Position) => getItemVisibility(position, scrollY, scrollX, layoutHeight, layoutWidth, itemOverscan),
        [scrollY, scrollX, layoutHeight, layoutWidth, itemOverscan],
    );

    const isChannelVisible = React.useCallback(
        (position: Pick<Position, 'top'>) => getSidebarItemVisibility(position, scrollY, layoutHeight, itemOverscan),
        [scrollY, layoutHeight, itemOverscan],
    );

    const getEpgProps = () => ({
        isRTL,
        isSidebar,
        isLine,
        isTimeline,
        width,
        height,
        sidebarWidth,
        ref: containerRef,
        onLayout,
        theme,
    });

    const getLayoutProps = () => ({
        programs,
        channels,
        startDate,
        endDate,
        scrollY,
        onScroll,
        isRTL,
        isBaseTimeFormat,
        isSidebar,
        isTimeline,
        isLine,
        isProgramVisible,
        isChannelVisible,
        dayWidth,
        hourWidth,
        sidebarWidth,
        itemHeight,
        ...dayWidthResourcesProps,
        ref: scrollBoxRef,
    });

    return {
        getEpgProps,
        getLayoutProps,
        onScrollToNow,
        onScrollTop,
        onScrollLeft,
        onScrollRight,
        scrollY,
        scrollX,
    };
}
