import * as React from "react";

// Import interfaces
import { ChannelWithPosition } from "@/types/timeline/types";

// Import styles
import { ChannelStyled } from "./styles";

interface ChannelProps<T> {
  channel: T;
  onClick?: (v: ChannelWithPosition) => void;
}

const { ChannelBox, ChannelLogo } = ChannelStyled;

export function Channel<T extends ChannelWithPosition>({
  channel,
  onClick,
}: ChannelProps<T>) {
  const { position, logo } = channel;
  return (
    <ChannelBox
      testID="sidebar-item"
      onPress={() => onClick?.(channel)}
      {...position}
    >
      <ChannelLogo src={logo} alt="Logo" />
    </ChannelBox>
  );
}
