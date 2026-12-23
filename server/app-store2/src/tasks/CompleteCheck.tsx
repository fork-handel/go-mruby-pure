import { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { Easing, interpolateColor, useAnimatedProps, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { ClipPath, Defs, G, Path } from 'react-native-svg';

import { AnimatedStroke } from './AnimatedStroke';

// After react-native-checkbox-reanimated (craftzdog): the same box and tick, drawn in a 64 unit square.
const MARGIN = 10;
const SIZE = 64 + MARGIN;
const TICK = 'M15 31.1977C23.1081 36.4884 29.5946 43 29.5946 43C29.5946 43 37.5 25.5 69 1.5';
const BOX =
  'M24 0.5H40C48.5809 0.5 54.4147 2.18067 58.117 5.88299C61.8193 9.58532 63.5 15.4191 63.5 24V40C63.5 48.5809 61.8193 54.4147 58.117 58.117C54.4147 61.8193 48.5809 63.5 40 63.5H24C15.4191 63.5 9.58532 61.8193 5.88299 58.117C2.18067 54.4147 0.5 48.5809 0.5 40V24C0.5 15.4191 2.18067 9.58532 5.88299 5.88299C9.58532 2.18067 15.4191 0.5 24 0.5Z';

const ACCENT = '#78aeed';
const TICK_COLOR = '#ffffff';
const OUTLINE = 'rgba(255, 255, 255, 0.35)';

const AnimatedPath = Animated.createAnimatedComponent(Path);

let clips = 0;

/** The completion check: the box fills with the accent colour and the tick is drawn in, with a small press and a spring as it lands. */
export function CompleteCheck({ checked, label, onPress, size = 24 }: { checked: boolean; label: string; onPress: () => void; size?: number }) {
  const progress = useSharedValue(checked ? 1 : 0);
  const pop = useSharedValue(1);
  const clip = `box-${++clips}`;

  useEffect(() => {
    progress.value = withTiming(checked ? 1 : 0, { duration: checked ? 320 : 140, easing: Easing.linear });
    if (checked) pop.value = withSequence(withTiming(0.8, { duration: 90 }), withSpring(1, { damping: 7, stiffness: 240 }));
  }, [checked, progress, pop]);

  const box = useAnimatedProps(() => {
    const eased = Easing.bezierFn(0.16, 1, 0.3, 1)(progress.value);
    return {
      stroke: interpolateColor(eased, [0, 1], [OUTLINE, ACCENT], 'RGB'),
      fill: interpolateColor(eased, [0, 1], ['rgba(120, 174, 237, 0)', ACCENT], 'RGB'),
    };
  });
  const press = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));

  return (
    <Pressable accessibilityRole='checkbox' accessibilityState={{ checked }} accessibilityLabel={label} onPress={onPress} hitSlop={8}>
      <Animated.View style={[{ width: size, height: size }, press]}>
        <View pointerEvents='none' style={{ width: size, height: size }}>
          <Svg width={size} height={size} viewBox={[-MARGIN / 2, -MARGIN / 2, SIZE, SIZE].join(' ')}>
            <Defs>
              <ClipPath id={clip}>
                <Path d={BOX} fill='white' />
              </ClipPath>
            </Defs>
            <AnimatedPath d={BOX} strokeWidth={7} strokeLinejoin='round' strokeLinecap='round' animatedProps={box} />
            <G clipPath={`url(#${clip})`}>
              <AnimatedStroke progress={progress} d={TICK} stroke={TICK_COLOR} strokeWidth={10} strokeLinejoin='round' strokeLinecap='round' />
            </G>
          </Svg>
        </View>
      </Animated.View>
    </Pressable>
  );
}
