import AdwDialog from '@/components/adw/AdwDialog';
import {useState} from 'react';
import GtkEntry from '@/components/adw/GtkEntry';
import GtkBox from '@/components/adw/GtkBox';
import GtkLabel from '@/components/adw/GtkLabel';
import GtkButton from '@/components/adw/GtkButton';

/**
 * Port of web-pkg/src/components/Modals/DatePickerModal.vue: pick a link
 * expiration date.
 *
 * Web's `oc-datepicker` is a full calendar widget; there is no date-picker
 * library here (no new dependencies), so the date is a plain `YYYY-MM-DD`
 * text input, validated the same way (must parse, must be `>= minDate`).
 * This renders its own backdrop/card — see the "modals are plain
 * components" note in app/dialog.tsx — instead of web's shared `oc-modal`
 * shell, since there's no equivalent host here.
 */
export default function DatePickerModal({
    minDate,
    currentDate,
    onConfirm,
    onCancel,
}: {
    /** ISO `YYYY-MM-DD`. */
    minDate?: string;
    currentDate?: string;
    onConfirm: (date: string) => void;
    onCancel: () => void;
}) {
    const [value, setValue] = useState(currentDate ?? '');

    const parsed = (s: string) => {
        const d = new Date(s);
        return Number.isNaN(d.getTime()) ? undefined : d;
    };
    const date = parsed(value);
    const min = minDate ? parsed(minDate) : undefined;
    const valid = !!date && (!min || date >= min);

    return (
        <AdwDialog title='Pick a Date' onClose={onCancel} contentWidth={360}>
            <GtkBox className='gap-3 self-stretch p-4'>
                <GtkLabel className='mb-2'>
                    Expiration date <GtkLabel>*</GtkLabel>
                </GtkLabel>
                <GtkEntry
                    value={value}
                    onChangeText={setValue}
                    placeholder='YYYY-MM-DD'
                    autoFocus
                    className='min-h-[34px] w-full rounded-[9px] bg-[color-mix(in_srgb,var(--color-window-fg-color)_10%,transparent)] px-[9px] text-[13.5px] text-window-fg-color'
                />
                <GtkBox className='mt-4 flex-row justify-end'>
                    <GtkButton variant='suggested-action' disabled={!valid} onPress={() => date && onConfirm(value)}>
                        <GtkLabel>Confirm</GtkLabel>
                    </GtkButton>
                </GtkBox>
            </GtkBox>
        </AdwDialog>
    );
}
