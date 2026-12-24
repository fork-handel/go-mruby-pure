import * as React from 'react';
import {Image, Pressable, PressableProps} from 'react-native';

import {useTheme} from '@/lib/timeline/theme';

export const ChannelBox = ({top, height, style, ...rest}: PressableProps & {top: number; height: number}) => {
    const theme = useTheme();
    return (
        <Pressable
            {...rest}
            style={[
                {
                    position: 'absolute',
                    top,
                    height,
                    width: '100%',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: theme.primary[900],
                },
                style as object,
            ]}
        />
    );
};

export const ChannelLogo = ({src}: {src: string; alt?: string}) => (
    <Image source={{uri: src}} resizeMode='contain' style={{width: 60, height: 60}} />
);
