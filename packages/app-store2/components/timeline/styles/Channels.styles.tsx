import * as React from 'react';
import {View} from 'react-native';

import {Layers} from '@/utils/timeline';
import {useTheme} from '@/lib/timeline/theme';

/** The sidebar. Its channels are positioned within it, and Layout moves it with the vertical scroll. */
export const Box = ({
    isRTL,
    width,
    children,
    ...rest
}: {
    isTimeline: boolean;
    isRTL: boolean;
    width: number;
    bottom: number;
    testID?: string;
    children?: React.ReactNode;
}) => {
    const theme = useTheme();
    return (
        <View
            testID={rest.testID}
            style={{
                width,
                zIndex: Layers.Sidebar,
                backgroundColor: theme.primary[900],
                transform: isRTL ? [{scaleX: -1}] : undefined,
            }}
        >
            {children}
        </View>
    );
};
