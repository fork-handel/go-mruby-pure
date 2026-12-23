import React from "react";
import { ScrollView, View } from "react-native";

// Import types
import {
  ProgramItem,
  ProgramWithPosition,
  ChannelWithPosition,
  DateTime,
  Position,
  BaseTimeFormat,
} from "../helpers/types";

// Import helpers
import {
  getProgramOptions,
  isFutureTime,
  ITEM_HEIGHT,
  Layers,
  ScrollBoxHandle,
  ScrollOffset,
} from "../helpers";

// Import styles
import { EpgStyled } from "../styles";

// Import components
import { Timeline, Channels, Program, Line } from "../components";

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
  isChannelVisible: (position: Pick<Position, "top">) => boolean;
  renderProgram?: (v: {
    program: ProgramItem;
    isRTL: boolean;
    isBaseTimeFormat: BaseTimeFormat;
  }) => React.ReactNode;
  renderChannel?: (v: { channel: ChannelWithPosition }) => React.ReactNode;
  renderTimeline?: (v: RenderTimeline) => React.ReactNode;
}

const { ScrollBox, Content } = EpgStyled;

const TIMELINE_OFFSET = ITEM_HEIGHT - 20;

export const Layout =
  ({ ref: scrollBoxRef, ...props }: LayoutProps) => {
    const { channels, programs, startDate, endDate } = props;
    const { dayWidth, hourWidth, sidebarWidth, itemHeight } = props;
    const { numberOfHoursInDay, offsetStartHoursRange } = props;
    const {
      isSidebar = true,
      isTimeline = true,
      isLine = true,
      isBaseTimeFormat = false,
      isRTL = false,
    } = props;

    const {
      onScroll,
      isProgramVisible,
      isChannelVisible,
      renderProgram,
      renderChannel,
      renderTimeline,
    } = props;

    const channelsLength = channels.length;
    const contentHeight = React.useMemo(() => channelsLength * itemHeight, [
      channelsLength,
      itemHeight,
    ]);
    const isFuture = isFutureTime(endDate);

    // The timeline and the sidebar stay in view while the content scrolls beneath them,
    // so they follow the live (undebounced) offset.
    const topOffset = isTimeline ? TIMELINE_OFFSET : 0;
    const sidebarOffset = isSidebar ? sidebarWidth : 0;
    const verticalRef = React.useRef<React.ComponentRef<typeof ScrollView>>(null);
    const horizontalRef = React.useRef<React.ComponentRef<typeof ScrollView>>(null);
    const [offset, setOffset] = React.useState<ScrollOffset>({ x: 0, y: 0 });

    React.useImperativeHandle(
      scrollBoxRef,
      () => ({
        scrollTo: ({ x, y, animated = true }) => {
          if (x !== undefined) horizontalRef.current?.scrollTo({ x, animated });
          if (y !== undefined) verticalRef.current?.scrollTo({ y, animated });
        },
      }),
      []
    );

    const offsetRef = React.useRef<ScrollOffset>(offset);
    const handleScroll = (next: Partial<ScrollOffset>) => {
      offsetRef.current = { ...offsetRef.current, ...next };
      setOffset(offsetRef.current);
      onScroll(offsetRef.current);
    };

    const renderPrograms = (program: ProgramWithPosition) => {
      const { position } = program;
      const isVisible = isProgramVisible(position);

      if (isVisible) {
        const options = getProgramOptions(program);
        if (renderProgram)
          return renderProgram({
            program: options,
            isRTL,
            isBaseTimeFormat,
          });
        return (
          <Program
            key={program.data.id}
            isRTL={isRTL}
            isBaseTimeFormat={isBaseTimeFormat}
            program={options}
          />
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
        return renderTimeline({ ...timeProps, ...props });
      }
      return <Timeline {...timeProps} {...props} />;
    };

    return (
      <ScrollBox isRTL={isRTL}>
        <ScrollView
          ref={verticalRef}
          nestedScrollEnabled
          scrollEventThrottle={16}
          onScroll={(e) => handleScroll({ y: e.nativeEvent.contentOffset.y })}
        >
          <ScrollView
            horizontal
            ref={horizontalRef}
            nestedScrollEnabled
            scrollEventThrottle={16}
            onScroll={(e) => handleScroll({ x: e.nativeEvent.contentOffset.x })}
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
                testID="content"
                sidebarWidth={sidebarWidth}
                isSidebar={isSidebar}
                top={topOffset}
                width={dayWidth}
                height={contentHeight}
              >
                {programs.map((program) =>
                  renderPrograms(program as ProgramWithPosition)
                )}
              </Content>
            </View>
          </ScrollView>
        </ScrollView>
        {isTimeline && (
          <View
            pointerEvents="box-none"
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              height: TIMELINE_OFFSET,
              overflow: "hidden",
              zIndex: Layers.Timeline,
            }}
          >
            <View
              style={{
                width: sidebarOffset + dayWidth,
                transform: [{ translateX: -offset.x }],
              }}
            >
              {renderTopbar()}
            </View>
          </View>
        )}
        {isSidebar && (
          <View
            pointerEvents="box-none"
            style={{
              position: "absolute",
              top: topOffset,
              bottom: 0,
              left: 0,
              overflow: "hidden",
              zIndex: Layers.Sidebar,
            }}
          >
            <Channels
              isRTL={isRTL}
              isTimeline={isTimeline}
              isChannelVisible={isChannelVisible}
              sidebarWidth={sidebarWidth}
              channels={channels as ChannelWithPosition[]}
              scrollY={offset.y}
              renderChannel={renderChannel}
            />
          </View>
        )}
      </ScrollBox>
    );
  }
