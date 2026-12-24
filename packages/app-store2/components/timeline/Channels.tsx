import * as React from "react";
import { View } from "react-native";

// Import interfaces
import { ChannelWithPosition } from "@/types/timeline/types";

// Import styles
import { ChannelsStyled } from "./styles";

// Import Components
import { Channel } from "./Channel";

interface ChannelsProps {
  isTimeline: boolean;
  isRTL: boolean;
  isChannelVisible: (position: any) => boolean;
  channels: ChannelWithPosition[];
  scrollY: number;
  sidebarWidth: number;
  renderChannel?: (v: { channel: ChannelWithPosition }) => React.ReactNode;
}

const { Box } = ChannelsStyled;

export function Channels(props: ChannelsProps) {
  const { channels, scrollY, sidebarWidth, renderChannel } = props;
  const { isRTL, isTimeline, isChannelVisible } = props;

  const renderChannels = (channel: ChannelWithPosition) => {
    const isVisible = isChannelVisible(channel.position);
    if (isVisible) {
      if (renderChannel) return renderChannel({ channel });
      return <Channel key={channel.uuid} channel={channel} />;
    }
    return null;
  };

  const height = channels.length * (channels[0]?.position.height ?? 0);

  return (
    <Box
      testID="sidebar"
      isRTL={isRTL}
      isTimeline={isTimeline}
      width={sidebarWidth}
      bottom={scrollY}
    >
      <View style={{ height }}>
        {channels.map(renderChannels)}
      </View>
    </Box>
  );
}
