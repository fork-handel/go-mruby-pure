import * as React from 'react';
import {View, ViewProps} from 'react-native';
import Animated, {
    Easing,
    useAnimatedStyle,
    useSharedValue,
    withDelay,
    withRepeat,
    withSequence,
    withTiming,
} from 'react-native-reanimated';

import {Layers} from '@/utils/timeline';
import {useTheme} from '@/lib/timeline/theme';

export const Box = ({style, ...rest}: ViewProps) => {
    const theme = useTheme();
    return (
        <View
            {...rest}
            style={[
                {
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    bottom: 0,
                    width: '100%',
                    backgroundColor: theme.loader.bg,
                    justifyContent: 'center',
                    alignItems: 'center',
                    zIndex: Layers.Loader,
                },
                style,
            ]}
        />
    );
};

/** A bar that slides left by `animate.right[1]` and back, forever. */
export const Shape = ({
    width,
    color,
    marginRight,
    transition,
    animate,
}: {
    width: number;
    color: string;
    marginRight?: number;
    transition: {duration: number; ease?: string; delay?: number};
    animate: {right: string[]};
}) => {
    const {duration, delay = 0} = transition;
    const distance = parseFloat(animate.right[1]);
    const progress = useSharedValue(0);

    React.useEffect(() => {
        const half = {
            duration: (duration * 1000) / 2,
            easing: Easing.inOut(Easing.ease),
        };
        progress.value = withRepeat(
            withSequence(withDelay(delay * 1000, withTiming(1, half)), withTiming(0, half)),
            -1,
        );
    }, [progress, duration, delay]);

    const style = useAnimatedStyle(() => ({
        transform: [{translateX: -distance * progress.value}],
    }));

    return (
        <Animated.View
            style={[
                {
                    width: width * 0.42,
                    height: 18,
                    borderRadius: 45,
                    backgroundColor: color,
                    marginRight: marginRight ?? 0,
                },
                style,
            ]}
        />
    );
};
