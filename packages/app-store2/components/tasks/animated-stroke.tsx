// @ts-nocheck -- copied from craftzdog/react-native-checkbox-reanimated, which is typed for an older Reanimated
import React, {useEffect, useRef, useState} from 'react';
import Animated, {Easing, useAnimatedProps} from 'react-native-reanimated';
import {Path, PathProps} from 'react-native-svg';

interface AnimatedStrokeProps extends PathProps {
    progress: Animated.SharedValue<number>;
}

const AnimatedPath = Animated.createAnimatedComponent(Path);

const AnimatedStroke = ({progress, ...pathProps}: AnimatedStrokeProps) => {
    const [length, setLength] = useState(0);
    const ref = useRef<typeof AnimatedPath>(null);
    // Changed from the original: on the web a path has no onLayout and its ref has no getTotalLength. The checkmark is one
    // fixed shape of this length (its box is drawn whole, not in), so it is given.
    useEffect(() => setLength(76.4185), []);
    const animatedProps = useAnimatedProps(() => ({
        strokeDashoffset: Math.max(0, length - length * Easing.bezierFn(0.37, 0, 0.63, 1)(progress.value) - 0.1),
    }));

    return (
        <AnimatedPath
            animatedProps={animatedProps}
            fill='none'
            // @ts-ignore
            ref={ref}
            strokeDasharray={length}
            {...pathProps}
        />
    );
};

export default AnimatedStroke;
