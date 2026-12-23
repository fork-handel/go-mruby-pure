import * as React from "react";
import {
  Image,
  Pressable,
  PressableProps,
  Text,
  TextProps,
  View,
  ViewProps,
} from "react-native";

import { Layers } from "../helpers";
import { useTheme } from "../theme";

export const ProgramBox = ({
  width,
  style,
  ...rest
}: ViewProps & { width: number }) => (
  <View
    {...rest}
    style={[
      { position: "absolute", padding: width === 0 ? 0 : 4, overflow: "hidden" },
      style,
    ]}
  />
);

// React Native Web and the native renderer both take a CSS gradient as the background image.
const gradient = (...colors: string[]) =>
  ({
    experimental_backgroundImage: `linear-gradient(to right, ${colors.join(", ")})`,
    backgroundImage: `linear-gradient(to right, ${colors.join(", ")})`,
  }) as object;

export const ProgramContent = ({
  isLive,
  width,
  style,
  ...rest
}: Omit<PressableProps, "style"> & { isLive: boolean; width: number; style?: object }) => {
  const { primary, gradient: g } = useTheme();
  const hover = gradient(g.blue[900], g.blue[600]);

  return (
    <Pressable
      {...rest}
      style={(state) => [
        {
          position: "relative",
          flexDirection: "row",
          height: "100%",
          borderRadius: 8,
          paddingVertical: 10,
          paddingHorizontal: width < 30 ? 4 : 20,
          overflow: "hidden",
          backgroundColor: primary[600],
          zIndex: Layers.Program,
        },
        (state as { hovered?: boolean }).hovered && { backgroundColor: g.blue[600], ...hover },
        isLive && { backgroundColor: g.blue[600], ...gradient(g.blue[900], g.blue[600], g.blue[300]) },
        style,
      ]}
    />
  );
};

export const ProgramFlex = ({ style, ...rest }: ViewProps) => (
  <View
    {...rest}
    style={[{ width: "100%", flexDirection: "row", justifyContent: "flex-start" }, style]}
  />
);

export const ProgramTitle = ({ style, ...rest }: TextProps) => {
  const theme = useTheme();
  return (
    <Text
      numberOfLines={1}
      {...rest}
      style={[
        {
          fontSize: 14,
          textAlign: "left",
          marginTop: 0,
          marginBottom: 5,
          fontWeight: "500",
          color: theme.grey[300],
        },
        style,
      ]}
    />
  );
};

export const ProgramText = ({ style, ...rest }: TextProps) => {
  const theme = useTheme();
  return (
    <Text
      numberOfLines={1}
      {...rest}
      style={[
        {
          fontSize: 12.5,
          fontWeight: "400",
          color: theme.text.grey[500],
          textAlign: "left",
        },
        style,
      ]}
    />
  );
};

export const ProgramImage = ({ src }: { src: string; alt?: string }) => (
  <Image
    source={{ uri: src }}
    resizeMode="cover"
    style={{ marginRight: 15, borderRadius: 6, width: 100, height: "100%" }}
  />
);

export const ProgramStack = ({
  isRTL,
  style,
  ...rest
}: ViewProps & { isRTL?: boolean }) => (
  <View
    {...rest}
    style={[
      { overflow: "hidden", flexShrink: 1 },
      isRTL && {
        transform: [{ scaleX: -1 }],
        flexDirection: "column",
        alignItems: "flex-end",
      },
      style,
    ]}
  />
);
