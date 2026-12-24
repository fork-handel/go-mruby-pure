import type {ReactNode} from 'react';
import {View} from 'react-native';
import GtkLabel from '@plaatfm/ui/GtkLabel';

/** View heading (Planify Widgets/ViewTitle): title, optional subtitle, trailing actions. */
export function ViewTitle({title, subtitle, children}: {title: string; subtitle?: string; children?: ReactNode}) {
    return (
        <View className='flex-row items-center justify-between gap-2'>
            <View>
                <GtkLabel variant='title-2'>{title}</GtkLabel>
                {subtitle ? <GtkLabel dimmed>{subtitle}</GtkLabel> : null}
            </View>
            {children}
        </View>
    );
}
