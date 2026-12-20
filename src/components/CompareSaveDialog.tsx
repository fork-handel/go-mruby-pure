import {useEffect, useRef, useState} from 'react';
import GtkBox from '@/components/adw/GtkBox';
import GtkButton from '@/components/adw/GtkButton';
import GtkImage from '@/components/adw/GtkImage';
import GtkLabel from '@/components/adw/GtkLabel';
import {compareSaveDialog} from '@/components/adw/gtk';
import {cn} from '@/lib/cn';

export {compareSaveDialog};

/**
 * web-pkg/src/components/SideBar/CompareSaveDialog.vue: the footer of an
 * editing panel. It says whether anything is unsaved, and after a save it
 * says "Changes saved" for a moment before going back to "No changes".
 */
export default function CompareSaveDialog({
    unsavedChanges,
    confirmButtonDisabled = false,
    confirmTestID,
    onRevert,
    onConfirm,
    className,
}: {
    unsavedChanges: boolean;
    confirmButtonDisabled?: boolean;
    confirmTestID?: string;
    onRevert: () => void;
    onConfirm: () => void;
    className?: string;
}) {
    const [saved, setSaved] = useState(false);
    const was = useRef(unsavedChanges);

    // Going from dirty to clean is a save, which is what upstream watches for.
    // Becoming dirty again clears the saved state: the cleanup below would
    // otherwise cancel the 3s timer and leave "Changes saved" showing over
    // unsaved edits made within the window.
    useEffect(() => {
        if (unsavedChanges) {
            setSaved(false);
        }
        if (was.current && !unsavedChanges) {
            setSaved(true);
            const timer = setTimeout(() => setSaved(false), 3000);
            was.current = unsavedChanges;
            return () => clearTimeout(timer);
        }
        was.current = unsavedChanges;
    }, [unsavedChanges]);

    const styles = compareSaveDialog({enabled: unsavedChanges && !confirmButtonDisabled});

    return (
        <GtkBox className={cn(styles.root(), className)}>
            {saved ? (
                <GtkBox className={styles.state()}>
                    <GtkImage name='circle-check' size={16} className={styles.saved()} />
                    <GtkLabel className={styles.text()} testID='Changes saved'>
                        Changes saved
                    </GtkLabel>
                </GtkBox>
            ) : (
                <GtkLabel className={styles.text()}>{unsavedChanges ? 'Unsaved changes' : 'No changes'}</GtkLabel>
            )}

            <GtkBox className={styles.buttons()}>
                <GtkButton
                    accessibilityRole='button'
                    accessibilityLabel='Revert'
                    disabled={!unsavedChanges}
                    onPress={onRevert}
                    className={styles.revert()}
                >
                    <GtkLabel className={styles.revertLabel()}>Revert</GtkLabel>
                </GtkButton>
                <GtkButton
                    accessibilityRole='button'
                    accessibilityLabel='Save'
                    testID={confirmTestID}
                    disabled={!unsavedChanges || confirmButtonDisabled}
                    onPress={onConfirm}
                    className={styles.confirm()}
                >
                    <GtkLabel className={styles.confirmLabel()}>Save</GtkLabel>
                </GtkButton>
            </GtkBox>
        </GtkBox>
    );
}
