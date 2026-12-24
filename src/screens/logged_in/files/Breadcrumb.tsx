import {useState} from 'react';
import GtkButton from '@plaatfm/ui/GtkButton';
import WindowCloseSymbolic from 'expo-icons-papyrus/icons/window-close-symbolic';
import GtkBox from '@plaatfm/ui/GtkBox';
import NautilusLocationEntry from '@plaatfm/ui/NautilusLocationEntry';
import NautilusPathBar, {type PathSegment, type PathSegmentType} from '@plaatfm/ui/NautilusPathBar';
import {cn} from '@plaatfm/ui/cn';

/**
 * nautilus-toolbar.blp's `toolbar_switcher`, minus the search page: the path bar
 * and the location entry are the two ways of showing one location, and the
 * current folder's button (`toolbar.edit-location`) swaps between them.
 */
import {logDebug} from '@plaatfm/core/utils/log';

export default function Breadcrumb({
    root,
    rootType = 'mount',
    path,
    completions,
    onNavigate,
}: {
    root: string;
    /** setup_button_type()'s verdict for the root, which the caller's location knows. */
    rootType?: PathSegmentType;
    path: string;
    /** Absolute paths the location entry completes against. */
    completions?: string[];
    onNavigate: (path: string) => void;
}) {
    logDebug('Breadcrumb: rendering', root, path);
    const [editing, setEditing] = useState(false);
    const parts = path.split('/').filter(Boolean);

    const segments: PathSegment[] = [
        {key: '/', label: root, type: rootType},
        ...parts.map((label, i) => ({key: `/${parts.slice(0, i + 1).join('/')}`, label})),
    ];

    if (editing) {
        return (
            <GtkBox className={cn('w-full flex-1 flex-row items-center gap-1')}>
                <NautilusLocationEntry
                    location={path}
                    completions={completions}
                    onLocationChanged={(next) => {
                        setEditing(false);
                        onNavigate(next);
                    }}
                    onCancel={() => setEditing(false)}
                />
                <GtkButton
                    flat
                    accessibilityRole='button'
                    accessibilityLabel='Cancel'
                    onPress={() => setEditing(false)}
                    className={cn('h-[34px] w-[34px] shrink-0 items-center justify-center')}
                >
                    <WindowCloseSymbolic size={16} colorClassName='' />
                </GtkButton>
            </GtkBox>
        );
    }

    return <NautilusPathBar segments={segments} onNavigate={onNavigate} onEditLocation={() => setEditing(true)} />;
}
