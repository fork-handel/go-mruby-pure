import type {ReactNode} from 'react';
import {View} from 'react-native';
import AdwPreferencesGroup from '@plaatfm/ui/AdwPreferencesGroup';

import {SectionRow} from './SectionRow';

/** Board of sections (Planify Layouts/SectionBoard + Widgets/SectionsOrderPopover): one boxed group per section, tasks supplied by the caller. */
export function SectionBoard({
    sections,
    renderTasks,
    onAddToSection,
}: {
    sections: Array<{id: string; title: string; count: number}>;
    renderTasks: (sectionId: string) => ReactNode;
    onAddToSection?: (sectionId: string) => void;
}) {
    return (
        <View className='gap-3'>
            {sections.map((section) => (
                <AdwPreferencesGroup key={section.id} title={section.title}>
                    <SectionRow
                        title={section.title}
                        count={section.count}
                        onAdd={onAddToSection ? () => onAddToSection(section.id) : undefined}
                    />
                    {renderTasks(section.id)}
                </AdwPreferencesGroup>
            ))}
        </View>
    );
}
