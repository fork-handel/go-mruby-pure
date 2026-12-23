import { useEffect, useRef, useState } from 'react';
import Animated, { Easing, useAnimatedProps, type SharedValue } from 'react-native-reanimated';
import { Path, type PathProps } from 'react-native-svg';

const AnimatedPath = Animated.createAnimatedComponent(Path);

/** A path drawn in as `progress` goes from 0 to 1, by moving its dash along it (as react-native-checkbox-reanimated does). */
export function AnimatedStroke({ progress, ...pathProps }: PathProps & { progress: SharedValue<number> }) {
  const [length, setLength] = useState(0);
  const ref = useRef<{ getTotalLength(): number } | null>(null);
  // react-native-svg paths have no layout event on the web: the length is read once the path is there.
  useEffect(() => {
    const total = ref.current?.getTotalLength();
    if (total) setLength(total);
  }, [pathProps.d]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: Math.max(0, length - length * Easing.bezierFn(0.37, 0, 0.63, 1)(progress.value) - 0.1),
  }));

  return (
    <AnimatedPath
      animatedProps={animatedProps}
      fill='none'
      // @ts-ignore: the ref of an animated svg path has the path's methods
      ref={ref}
      strokeDasharray={length}
      {...pathProps}
      strokeOpacity={length ? pathProps.strokeOpacity : 0}
    />
  );
}
