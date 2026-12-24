import {APP_FILES_FOLDER_VIEWS_FOLDER} from '@plaatfm/extension-system/extension-points';
import {useExtensionPoint} from '@/extensions/points';
import {useAnchor} from '@plaatfm/ui/Popover';
import AdwSplitButton from '@plaatfm/ui/AdwSplitButton';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkModelButton from '@plaatfm/ui/GtkModelButton';
import GtkPopoverMenu, {GtkPopoverSeparator} from '@plaatfm/ui/GtkPopoverMenu';
import GtkPopoverMenuSection from '@plaatfm/ui/GtkPopoverMenuSection';
import type {PointIdOf} from '@plaatfm/extension-system/extension-points';
import {setSort, setViewMode, toggleHiddenFiles, type Prefs, type ViewMode} from '@plaatfm/core/store/prefs_store';
import {usePrefs} from '@/hooks/prefs';

const SORT_OPTIONS: {id: Prefs['sortBy']; label: string}[] = [
    {id: 'name', label: 'Name'},
    {id: 'mtime', label: 'Last Modified'},
    {id: 'size', label: 'Size'},
];

/**
 * View options, matching Nautilus' view controls: a split button whose main
 * action toggles the view mode and whose arrow opens the view options menu.
 */
import {logDebug} from '@plaatfm/core/utils/log';

export default function ViewOptions({point = APP_FILES_FOLDER_VIEWS_FOLDER}: {point?: PointIdOf<'folderView'>}) {
    logDebug('ViewOptions: rendering', point);
    const {viewMode, showHiddenFiles, sortBy} = usePrefs();
    const {folderView: views} = useExtensionPoint(point);
    const menu = useAnchor();

    const active = views.find((view) => view.name === viewMode);

    const toggleView = () => {
        if (views.length < 2) {
            menu.open();
            return;
        }
        const idx = views.findIndex((view) => view.name === viewMode);
        const next = views[(idx + 1) % views.length];
        setViewMode(next.name as ViewMode);
    };

    return (
        <GtkBox ref={menu.ref} collapsable={false}>
            <AdwSplitButton
                variant='flat'
                label='View options'
                icon={(active?.icon as any) ?? 'list'}
                onPress={toggleView}
                onPressArrow={menu.open}
            />
            <GtkPopoverMenu anchor={menu.anchor} onClose={menu.close}>
                <GtkPopoverMenuSection label='Sort'>
                    {SORT_OPTIONS.map((option) => (
                        <GtkModelButton
                            key={option.id}
                            label={option.label}
                            checked={sortBy === option.id}
                            radio
                            onPress={() => {
                                setSort(option.id);
                            }}
                        />
                    ))}
                </GtkPopoverMenuSection>
                <GtkPopoverSeparator />
                <GtkPopoverMenuSection>
                    <GtkModelButton
                        label='Show Hidden Files'
                        checked={showHiddenFiles}
                        onPress={() => {
                            toggleHiddenFiles();
                        }}
                    />
                </GtkPopoverMenuSection>
            </GtkPopoverMenu>
        </GtkBox>
    );
}
