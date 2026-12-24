import * as React from "react";
import { View } from "react-native";

import { Layers } from "../helpers";
import { useTheme } from "../theme";

export const Box = ({ height, left }: { height: number; left: number }) => {
  const theme = useTheme();
  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        top: 64,
        left,
        height,
        width: 3,
        backgroundColor: theme.green[300],
        zIndex: Layers.Line,
      }}
    />
  );
};
