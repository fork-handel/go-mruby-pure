import * as React from 'react';
import {Text, TextProps, View, ViewProps} from 'react-native';

import {ITEM_HEIGHT, Layers} from '@/utils/timeline';
import {useTheme} from '@/lib/timeline/theme';

export const TimelineTime = ({
    isBaseTimeFormat,
    isRTL,
    isFirst,
    style,
    ...rest
}: TextProps & {
    isBaseTimeFormat?: boolean;
    isRTL?: boolean;
    /** The first hour of the timeline starts at the edge, the others are centred on their divider. */
    isFirst?: boolean;
}) => {
    const theme = useTheme();
    const left = isFirst ? 0 : isRTL && isBaseTimeFormat ? -32 : -18;
    return (
        <Text
            {...rest}
            style={[
                {
                    color: theme.text.grey[300],
                    fontSize: 14,
                    position: 'absolute',
                    top: 18,
                    left,
                    transform: isRTL ? [{scaleX: -1}] : undefined,
                },
                style,
            ]}
        />
    );
};

export const TimelineDividers = ({style, ...rest}: ViewProps) => (
    <View
        {...rest}
        style={[
            {
                flex: 1,
                width: '100%',
                flexDirection: 'row',
                alignItems: 'flex-end',
                paddingBottom: 6,
            },
            style,
        ]}
    />
);

export const TimelineDivider = ({width}: {width: number}) => {
    const theme = useTheme();
    return (
        <View
            style={{
                backgroundColor: theme.timeline.divider.bg,
                height: 10,
                width: 1,
                marginRight: width / 4 - 1,
            }}
        />
    );
};

export const TimelineWrapper = ({
    isSidebar,
    dayWidth,
    sidebarWidth,
    style,
    ...rest
}: ViewProps & {
    isSidebar: boolean;
    dayWidth: number;
    sidebarWidth: number;
}) => {
    const theme = useTheme();
    return (
        <View
            {...rest}
            style={[
                {
                    marginLeft: isSidebar ? sidebarWidth : 0,
                    flexDirection: 'row',
                    height: ITEM_HEIGHT - 20,
                    width: dayWidth,
                    backgroundColor: theme.primary[900],
                    zIndex: Layers.Timeline,
                },
                style,
            ]}
        />
    );
};

export const TimelineBox = ({width, style, ...rest}: ViewProps & {width: number}) => (
    <View {...rest} style={[{width, position: 'relative'}, style]} />
);
