import * as React from 'react';
import {View, ViewProps} from 'react-native';

import {Layers} from '@/utils/timeline';
import {useTheme} from '@/lib/timeline/theme';

export const Container = ({
    height,
    width,
    style,
    ...rest
}: ViewProps & {
    height?: number;
    width?: number;
    ref?: React.Ref<React.ComponentRef<typeof View>>;
}) => (
    <View
        {...rest}
        style={[
            {
                padding: 5,
                height: height ? height : '100%',
                width: width ? width : '100%',
            },
            style,
        ]}
    />
);

export const Wrapper = ({style, ...rest}: ViewProps) => (
    <View
        {...rest}
        style={[
            {
                height: '100%',
                width: '100%',
                flexDirection: 'column',
                position: 'relative',
                borderRadius: 6,
                overflow: 'hidden',
            },
            style,
        ]}
    />
);

/** The viewport the scrolling layout is clipped to. */
export const ScrollBox = ({isRTL, style, ...rest}: ViewProps & {isRTL?: boolean}) => {
    const theme = useTheme();
    return (
        <View
            {...rest}
            style={[
                {
                    height: '100%',
                    width: '100%',
                    position: 'relative',
                    overflow: 'hidden',
                    backgroundColor: theme.primary[900],
                    transform: isRTL ? [{scaleX: -1}] : undefined,
                },
                style,
            ]}
        />
    );
};

export const Box = ({
    isRTL,
    width,
    height,
    left = 0,
    top = 0,
    ...rest
}: ViewProps & {
    isRTL?: boolean;
    width: number;
    height: number;
    left?: number;
    top?: number;
}) => {
    const theme = useTheme();
    return (
        <View
            {...rest}
            style={[
                {
                    position: 'absolute',
                    height,
                    width,
                    top,
                    backgroundColor: theme.primary[900],
                    zIndex: Layers.EpgCornerBox,
                },
                isRTL ? {right: 0} : {left},
            ]}
        />
    );
};

export const Content = ({
    width,
    height,
    sidebarWidth,
    isSidebar,
    top = 0,
    ...rest
}: ViewProps & {
    width: number;
    height: number;
    sidebarWidth: number;
    isSidebar: boolean;
    top?: number;
}) => {
    const theme = useTheme();
    return (
        <View
            {...rest}
            style={{
                position: 'absolute',
                top,
                left: isSidebar ? sidebarWidth : 0,
                height,
                width,
                backgroundColor: theme.primary[900],
            }}
        />
    );
};
