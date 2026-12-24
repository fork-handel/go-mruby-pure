import React from 'react';
import {View} from 'react-native';
import Animated, {runOnJS, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue} from 'react-native-reanimated';

// Import types
import {
    BaseTimeFormat,
    ChannelWithPosition,
    DateTime,
    Position,
    ProgramItem,
    ProgramWithPosition,
} from '@/types/timeline/types';

// Import helpers
import {getProgramOptions, isFutureTime, ITEM_HEIGHT, Layers, ScrollBoxHandle, ScrollOffset} from '@/utils/timeline';

// Import styles
import {EpgStyled} from './styles';

// Import components
import {Channels} from './Channels';
import {Line} from './Line';
import {Program} from './Program';
import {Timeline} from './Timeline';

interface RenderTimeline {
    isBaseTimeFormat: BaseTimeFormat;
    isSidebar: boolean;
    isRTL: boolean;
    sidebarWidth: number;
    hourWidth: number;
    numberOfHoursInDay: number;
    offsetStartHoursRange: number;
    dayWidth: number;
}

interface LayoutProps {
    programs: ProgramItem[];
    channels: ChannelWithPosition[];
    startDate: DateTime;
    endDate: DateTime;
    scrollY: number;
    dayWidth: number;
    hourWidth: number;
    numberOfHoursInDay: number;
    offsetStartHoursRange: number;
    sidebarWidth: number;
    itemHeight: number;
    ref: React.Ref<ScrollBoxHandle>;
    onScroll: (offset: ScrollOffset) => void;
    isRTL?: boolean;
    isBaseTimeFormat?: BaseTimeFormat;
    isSidebar?: boolean;
    isTimeline?: boolean;
    isLine?: boolean;
    isProgramVisible: (position: Position) => boolean;
    isChannelVisible: (position: Pick<Position, 'top'>) => boolean;
    renderProgram?: (v: {program: ProgramItem; isRTL: boolean; isBaseTimeFormat: BaseTimeFormat}) => React.ReactNode;
    renderChannel?: (v: {channel: ChannelWithPosition}) => React.ReactNode;
    renderTimeline?: (v: RenderTimeline) => React.ReactNode;
}

const {ScrollBox, Content} = EpgStyled;

const TIMELINE_OFFSET = ITEM_HEIGHT - 20;

export const Layout = ({ref: scrollBoxRef, ...props}: LayoutProps) => {
    const {channels, programs, startDate, endDate} = props;
    const {dayWidth, hourWidth, sidebarWidth, itemHeight} = props;
    const {numberOfHoursInDay, offsetStartHoursRange} = props;
    const {isSidebar = true, isTimeline = true, isLine = true, isBaseTimeFormat = false, isRTL = false} = props;

    const {onScroll, isProgramVisible, isChannelVisible, renderProgram, renderChannel, renderTimeline} = props;

    const channelsLength = channels.length;
    const contentHeight = React.useMemo(() => channelsLength * itemHeight, [channelsLength, itemHeight]);
    const isFuture = isFutureTime(endDate);

    // The timeline and the sidebar stay in view while the content scrolls beneath them.
    const topOffset = isTimeline ? TIMELINE_OFFSET : 0;
    const sidebarOffset = isSidebar ? sidebarWidth : 0;
    const verticalRef = React.useRef<React.ComponentRef<typeof Animated.ScrollView>>(null);
    const horizontalRef = React.useRef<React.ComponentRef<typeof Animated.ScrollView>>(null);

    // The overlays follow the scroll on the UI thread: the offsets live in shared values,
    // so a scroll never re-renders the layout. Only the (debounced) virtualization window
    // is reported back to JS.
    const scrollX = useSharedValue(0);
    const scrollY = useSharedValue(0);

    React.useImperativeHandle(
        scrollBoxRef,
        () => ({
            scrollTo: ({x, y, animated = true}) => {
                if (x !== undefined) horizontalRef.current?.scrollTo({x, animated});
                if (y !== undefined) verticalRef.current?.scrollTo({y, animated});
            },
        }),
        [],
    );

    const report = React.useCallback((x: number, y: number) => onScroll({x, y}), [onScroll]);

    const handleScrollX = useAnimatedScrollHandler((e) => {
        scrollX.value = e.contentOffset.x;
        runOnJS(report)(scrollX.value, scrollY.value);
    });

    const handleScrollY = useAnimatedScrollHandler((e) => {
        scrollY.value = e.contentOffset.y;
        runOnJS(report)(scrollX.value, scrollY.value);
    });

    const timelineStyle = useAnimatedStyle(() => ({
        transform: [{translateX: -scrollX.value}],
    }));

    const sidebarStyle = useAnimatedStyle(() => ({
        transform: [{translateY: -scrollY.value}],
    }));

    const renderPrograms = (program: ProgramWithPosition) => {
        const {position} = program;
        const isVisible = isProgramVisible(position);

        if (isVisible) {
            const options = getProgramOptions(program);
            if (renderProgram) {
                return renderProgram({
                    program: options,
                    isRTL,
                    isBaseTimeFormat,
                });
            }
            return (
                <Program key={program.data.id} isRTL={isRTL} isBaseTimeFormat={isBaseTimeFormat} program={options} />
            );
        }
        return null;
    };

    const renderTopbar = () => {
        const props = {
            sidebarWidth,
            isSidebar,
            isRTL,
            dayWidth,
            numberOfHoursInDay,
        };
        const timeProps = {
            offsetStartHoursRange,
            numberOfHoursInDay,
            isBaseTimeFormat,
            hourWidth,
        };
        if (renderTimeline) {
            return renderTimeline({...timeProps, ...props});
        }
        return <Timeline {...timeProps} {...props} />;
    };

    return (
        <ScrollBox isRTL={isRTL}>
            <Animated.ScrollView
                ref={verticalRef}
                nestedScrollEnabled
                scrollEventThrottle={16}
                onScroll={handleScrollY}
            >
                <Animated.ScrollView
                    horizontal
                    ref={horizontalRef}
                    nestedScrollEnabled
                    scrollEventThrottle={16}
                    onScroll={handleScrollX}
                >
                    <View
                        style={{
                            width: sidebarOffset + dayWidth,
                            height: topOffset + contentHeight,
                        }}
                    >
                        {isLine && isFuture && (
                            <Line
                                dayWidth={dayWidth}
                                hourWidth={hourWidth}
                                sidebarWidth={sidebarWidth}
                                startDate={startDate}
                                endDate={endDate}
                                height={contentHeight}
                            />
                        )}
                        <Content
                            testID='content'
                            sidebarWidth={sidebarWidth}
                            isSidebar={isSidebar}
                            top={topOffset}
                            width={dayWidth}
                            height={contentHeight}
                        >
                            {programs.map((program) => renderPrograms(program as ProgramWithPosition))}
                        </Content>
                    </View>
                </Animated.ScrollView>
            </Animated.ScrollView>
            {isTimeline && (
                <View
                    pointerEvents='box-none'
                    style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        right: 0,
                        height: TIMELINE_OFFSET,
                        overflow: 'hidden',
                        zIndex: Layers.Timeline,
                    }}
                >
                    <Animated.View style={[{width: sidebarOffset + dayWidth}, timelineStyle]}>
                        {renderTopbar()}
                    </Animated.View>
                </View>
            )}
            {isSidebar && (
                <View
                    pointerEvents='box-none'
                    style={{
                        position: 'absolute',
                        top: topOffset,
                        bottom: 0,
                        left: 0,
                        overflow: 'hidden',
                        zIndex: Layers.Sidebar,
                    }}
                >
                    <Animated.View style={sidebarStyle}>
                        <Channels
                            isRTL={isRTL}
                            isTimeline={isTimeline}
                            isChannelVisible={isChannelVisible}
                            sidebarWidth={sidebarWidth}
                            channels={channels as ChannelWithPosition[]}
                            scrollY={0}
                            renderChannel={renderChannel}
                        />
                    </Animated.View>
                </View>
            )}
        </ScrollBox>
    );
};
