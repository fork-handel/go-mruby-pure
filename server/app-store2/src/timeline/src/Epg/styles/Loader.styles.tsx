import * as React from "react";
import { Animated, Easing, Platform, View, ViewProps } from "react-native";

import { Layers } from "../helpers";
import { useTheme } from "../theme";

export const Box = ({ style, ...rest }: ViewProps) => {
  const theme = useTheme();
  return (
    <View
      {...rest}
      style={[
        {
          position: "absolute",
          top: 0,
          left: 0,
          bottom: 0,
          width: "100%",
          backgroundColor: theme.loader.bg,
          justifyContent: "center",
          alignItems: "center",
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
  transition: { duration: number; ease?: string; delay?: number };
  animate: { right: string[] };
}) => {
  const progress = React.useRef(new Animated.Value(0)).current;
  const { duration, delay = 0 } = transition;
  const distance = parseFloat(animate.right[1]);

  React.useEffect(() => {
    const step = (toValue: number) =>
      Animated.timing(progress, {
        toValue,
        duration: (duration * 1000) / 2,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: Platform.OS !== "web",
      });
    const loop = Animated.loop(
      Animated.sequence([Animated.delay(delay * 1000), step(1), step(0)])
    );
    loop.start();
    return () => loop.stop();
  }, [progress, duration, delay]);

  return (
    <Animated.View
      style={{
        width: width * 0.42,
        height: 18,
        borderRadius: 45,
        backgroundColor: color,
        marginRight: marginRight ?? 0,
        transform: [
          {
            translateX: progress.interpolate({
              inputRange: [0, 1],
              outputRange: [0, -distance],
            }),
          },
        ],
      }}
    />
  );
};
