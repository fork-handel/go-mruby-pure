import AdwDialog from '@/components/adw/AdwDialog';
import {useState} from 'react';
import AdwSpinner from '@/components/adw/AdwSpinner';
import GtkEntry from '@/components/adw/GtkEntry';
import {formatSize} from '@/extensions/files/components/ResourceSize';
import GtkBox from '@/components/adw/GtkBox';
import GtkImage from '@/components/adw/GtkImage';
import GtkLabel from '@/components/adw/GtkLabel';
import GtkButton from '@/components/adw/GtkButton';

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
    initialTotal = 0,
    onCancel,
    onConfirm,
}: {
    spaceName: string;
    /** Bytes; 0 means "No restriction". */
    initialTotal?: number;
    onCancel: () => void;
    onConfirm: (total: number) => Promise<void>;
}) {
    const [total, setTotal] = useState(initialTotal);
    const [customInput, setCustomInput] = useState('');
    const [busy, setBusy] = useState(false);

    const customValue = Number(customInput);
    const customValid = customInput.trim() !== '' && Number.isFinite(customValue) && customValue > 0;

    async function confirm() {
        if (busy) return;
        setBusy(true);
        try {
            await onConfirm(total);
        } finally {
            setBusy(false);
        }
    }

    return (
        <AdwDialog title='Quota' onClose={onCancel} contentWidth={360}>
            <GtkBox className='gap-3 self-stretch p-4'>
                <GtkLabel className='mb-2'>Change quota for »{spaceName}«</GtkLabel>

                <GtkBox className='gap-1'>
                    {PRESET_GB.map((gb) => {
                        const value = gb * 1_000_000_000;
                        const selected = total === value;
                        return (
                            <GtkButton
                                key={gb}
                                onPress={() => {
                                    setTotal(value);
                                    setCustomInput('');
                                }}
                                className={`flex-row items-center justify-between rounded-md px-2 py-2 ${
                                    selected ? '' : ''
                                }`}
                            >
                                <GtkLabel>{formatSize(value)}</GtkLabel>
                                {selected ? <GtkImage name='check' /> : null}
                            </GtkButton>
                        );
                    })}
                    <GtkButton
                        onPress={() => {
                            setTotal(0);
                            setCustomInput('');
                        }}
                        className={`flex-row items-center justify-between rounded-md px-2 py-2 ${
                            total === 0 ? '' : ''
                        }`}
                    >
                        <GtkLabel>No restriction</GtkLabel>
                        {total === 0 ? <GtkImage name='check' /> : null}
                    </GtkButton>
                </GtkBox>

                <GtkLabel className='mb-1 mt-3'>Or enter a custom value in bytes</GtkLabel>
                <GtkEntry
                    value={customInput}
                    onChangeText={(text) => {
                        setCustomInput(text);
                        const value = Number(text);
                        if (text.trim() !== '' && Number.isFinite(value) && value > 0) setTotal(value);
                    }}
                    keyboardType='numeric'
                    placeholder='Bytes'
                    className='min-h-[34px] w-full rounded-[9px] bg-[color-mix(in_srgb,var(--color-window-fg-color)_10%,transparent)] px-[9px] text-[13.5px] text-window-fg-color'
                />
                {customInput.trim() !== '' && !customValid ? (
                    <GtkLabel className='mt-1'>Enter a positive number of bytes</GtkLabel>
                ) : null}

                <GtkBox className='mt-3 flex-row justify-end gap-2'>
                    <GtkButton accessibilityRole='button' variant='flat' onPress={onCancel}>
                        <GtkLabel>Cancel</GtkLabel>
                    </GtkButton>
                    <GtkButton accessibilityRole='button' variant='suggested-action' disabled={busy} onPress={confirm}>
                        {busy ? <AdwSpinner /> : <GtkLabel>Confirm</GtkLabel>}
                    </GtkButton>
                </GtkBox>
            </GtkBox>
        </AdwDialog>
    );
}
