import {useMemo} from 'react';
import {View} from 'react-native';
import {addHours, startOfToday} from 'date-fns';

import {Epg, Layout} from '@/components/timeline';
import {useEpg} from '@/hooks/timeline';
import type {Program} from '@/types/timeline/interfaces';

const CHANNELS = ['Morning', 'Daytime', 'Evening', 'Late'].map((name, i) => ({
    uuid: `channel-${i}`,
    logo: `https://placehold.co/60x60/png?text=${name[0]}`,
    name,
}));

/** A day of back-to-back three hour programs on each channel, offset per channel so the rows differ. */
function dayOfPrograms(): Program[] {
    const midnight = startOfToday();
    return CHANNELS.flatMap((channel, c) =>
        Array.from({length: 8}, (_, i) => ({
            id: `${channel.uuid}-${i}`,
            channelUuid: channel.uuid,
            title: `${channel.name} ${i + 1}`,
            description: `Programme ${i + 1} on ${channel.name}`,
            image: `https://placehold.co/200x120/png?text=${i + 1}`,
            since: addHours(midnight, i * 3 + (c % 2)),
            till: addHours(midnight, i * 3 + 3),
        })),
    );
}

/** Timeline: a day's programmes laid out per channel, scrolling in both directions. */
export function Timeline() {
    const epg = useMemo(dayOfPrograms, []);
    const {getEpgProps, getLayoutProps} = useEpg({channels: CHANNELS, epg});

    return (
        <View className='flex-1 bg-window-bg-color'>
            <Epg {...getEpgProps()}>
                <Layout {...getLayoutProps()} />
            </Epg>
        </View>
    );
}
