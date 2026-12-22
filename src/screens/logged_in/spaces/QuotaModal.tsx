import GtkBox from '@plaatfm/ui/GtkBox';
import GtkButton from '@plaatfm/ui/GtkButton';
import GtkImage from '@plaatfm/ui/GtkImage';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import DialogEntry from '@/components/dialogs/DialogEntry';
import DialogFields from '@/components/dialogs/DialogFields';
import FormDialog from '@/components/dialogs/FormDialog';
import {formatSize} from '@/screens/logged_in/files/ResourceSize';

/**
 * Port of web-pkg/src/components/Spaces/QuotaModal.vue (with QuotaSelect.vue
 * inlined): a preset quota picker plus a free-text byte value, opened from
 * actions/spaces.ts's "space-edit-quota" the way CreateSpaceModal/
 * EmojiPickerModal are opened elsewhere in that file.
 *
 * Dropped versus web: multi-space batch editing (`spaces: SpaceResource[]`,
 * for the admin-settings bulk-edit case — this app has no such call site,
 * see actions/spaces.ts's own note on what's not ported) and the
 * `spacesMaxQuota` capability cap (Capabilities in state/capabilities.ts
 * carries no such field).
 */
const PRESET_GB = [1, 2, 5, 10, 50, 100];

export default function QuotaModal({
    spaceName,
    total,
    customInput,
    customError,
    saving,
    error,
    onSelectTotal,
    onCustomChange,
    onSubmit,
    onCancel,
}: {
    spaceName: string;
    /** Bytes; 0 means "No restriction". */
    total: number;
    customInput: string;
    customError?: string;
    saving: boolean;
    error: string;
    onSelectTotal: (total: number) => void;
    onCustomChange: (text: string) => void;
    onSubmit: () => void;
    onCancel: () => void;
}) {
    return (
        <FormDialog
            heading='Change quota'
            body={`Change quota for »${spaceName}«`}
            confirmLabel='Confirm'
            saving={saving}
            error={error}
            onSubmit={onSubmit}
            onCancel={onCancel}
        >
            <GtkBox className='gap-1'>
                {[...PRESET_GB.map((gb) => gb * 1_000_000_000), 0].map((value) => (
                    <GtkButton
                        key={value}
                        onPress={() => onSelectTotal(value)}
                        className='flex-row items-center justify-between rounded-md px-2 py-2'
                    >
                        <GtkLabel>{value === 0 ? 'No restriction' : formatSize(value)}</GtkLabel>
                        {total === value ? <GtkImage name='check' /> : null}
                    </GtkButton>
                ))}
            </GtkBox>
            <DialogFields onSubmit={onSubmit}>
                <DialogEntry
                    title='Custom value in bytes'
                    value={customInput}
                    onChangeText={onCustomChange}
                    keyboardType='numeric'
                    error={customError}
                />
            </DialogFields>
        </FormDialog>
    );
}
