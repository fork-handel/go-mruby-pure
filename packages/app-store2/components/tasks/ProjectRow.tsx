import {View} from 'react-native';
import AdwActionRow from '@plaatfm/ui/AdwActionRow';
import GtkButton from '@plaatfm/ui/GtkButton';
import GtkImage from '@plaatfm/ui/GtkImage';
import GtkLabel from '@plaatfm/ui/GtkLabel';

import type {Project} from '@/client/tasks/types';

/** Project row (Planify Layouts/ProjectRow + Widgets/ProjectItemRow): colour dot, name, selected check, overflow menu button. */
export function ProjectRow({
    project,
    selected = false,
    onPress,
    onMenu,
}: {
    project: Project;
    selected?: boolean;
    onPress?: () => void;
    onMenu?: () => void;
}) {
    return (
        <AdwActionRow
            title={<GtkLabel>{project.title ?? ''}</GtkLabel>}
            prefix={
                <View
                    style={{
                        width: 12,
                        height: 12,
                        borderRadius: 6,
                        backgroundColor: project.hex_color ? `#${project.hex_color}` : 'rgba(128,128,128,0.7)',
                    }}
                />
            }
            suffix={
                <View className='flex-row items-center gap-1'>
                    {selected ? <GtkImage name='check' size={16} /> : null}
                    {onMenu ? (
                        <GtkButton
                            variant='flat'
                            accessibilityLabel={`${project.title ?? 'Project'} options`}
                            onPress={onMenu}
                        >
                            <GtkImage name='ellipsis-vertical' size={16} />
                        </GtkButton>
                    ) : null}
                </View>
            }
            onPress={onPress}
        />
    );
}
