import React from "react";
import { LayoutChangeEvent, View } from "react-native";

// Import interfaces
import { Theme } from "@/types/timeline/interfaces";

// Import helpers
import { TIMELINE_HEIGHT } from "@/utils/timeline";

// Import theme
import { ThemeProvider } from "@/lib/timeline/theme";

// Import styles
import { EpgStyled } from "./styles";

// Import components
import { Loader } from "./Loader";

interface EpgProps {
  ref: React.RefObject<React.ComponentRef<typeof View> | null>;
  onLayout?: (e: LayoutChangeEvent) => void;
  width?: number;
  height?: number;
  isRTL?: boolean;
  isSidebar: boolean;
  isTimeline?: boolean;
  isLoading?: boolean;
  children: React.ReactNode;
  loader?: React.ReactNode;
  theme: Theme;
  sidebarWidth: number;
}

const { Container, Wrapper, Box } = EpgStyled;

export const Epg = ({
  children,
  width,
  height,
  sidebarWidth,
  theme,
  isRTL = false,
  isSidebar = true,
  isTimeline = true,
  isLoading = false,
  loader: LoaderComponent,
  ref: containerRef,
  onLayout,
}: EpgProps) => {
  const renderLoader = () => LoaderComponent ?? <Loader />;
  return (
    <ThemeProvider value={theme}>
      <Container
        testID="container"
        width={width}
        height={height}
        ref={containerRef}
        onLayout={onLayout}
      >
        <Wrapper>
          {isSidebar && isTimeline && (
            <Box
              isRTL={isRTL}
              width={sidebarWidth}
              height={TIMELINE_HEIGHT}
              left={0}
              top={0}
            />
          )}
          {isLoading && renderLoader()}
          {children}
        </Wrapper>
      </Container>
    </ThemeProvider>
  );
};
