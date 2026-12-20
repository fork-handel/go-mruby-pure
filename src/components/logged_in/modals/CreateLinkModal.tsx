import AdwDialog from '@/components/adw/AdwDialog';
import {useState} from 'react';
import GtkEntry from '@/components/adw/GtkEntry';
import GtkBox from '@/components/adw/GtkBox';
import GtkImage, {type IconName} from '@/components/adw/GtkImage';
import GtkLabel from '@/components/adw/GtkLabel';
import GtkButton from '@/components/adw/GtkButton';

export type LinkTypeOption = {
    type: string;
    displayName: string;
    description: string;
    icon: IconName;
};

/**
 * Port of web-pkg/src/components/CreateLinkModal.vue: create a public share
 * link, with an "advanced" step to pick a role, password and expiry.
 *
 * Simplifications vs. web:
 * - No `LinkRoleDropdown.vue` port (not in scope) — advanced mode lists
 *   `availableLinkTypes` as a plain tap list instead of a dropdown.
 * - No `usePasswordPolicyService` — the password field is a plain text
 *   input with no strength check or generator button; pass `passwordError`
 *   for server-side validation errors (e.g. banned-password 400s).
 * - Expiry is a plain `YYYY-MM-DD` text input (see DatePickerModal.tsx for
 *   why — no date-picker library).
 * - No embed-mode branch (`postMessage`) — `onConfirm` always means "copy
 *   the created link(s)"; the caller decides what"confirm" means for it.
 */
export default function CreateLinkModal({
    resourceCount,
    availableLinkTypes,
    selectedType,
    onSelectedTypeChange,
    password,
    onPasswordChange,
    passwordError,
    expiry,
    onExpiryChange,
    confirmDisabled = false,
    onConfirm,
    onCancel,
}: {
    resourceCount: number;
    availableLinkTypes: LinkTypeOption[];
    selectedType: string;
    onSelectedTypeChange: (type: string) => void;
    password: string;
    onPasswordChange: (value: string) => void;
    passwordError?: string;
    /** ISO `YYYY-MM-DD`, or empty for "no expiry". */
    expiry: string;
    onExpiryChange: (value: string) => void;
    confirmDisabled?: boolean;
    onConfirm: (options?: {copyPassword?: boolean}) => void;
    onCancel: () => void;
}) {
    const [advanced, setAdvanced] = useState(false);
    const selected = availableLinkTypes.find((t) => t.type === selectedType) ?? availableLinkTypes[0];

    return (
        <AdwDialog title='Share Link' onClose={onCancel} contentWidth={360}>
            <GtkBox className='gap-3 self-stretch p-4'>
                <GtkBox className='mb-2 flex-row items-start justify-between'>
                    <GtkBox className='flex-1 flex-row items-center gap-2'>
                        <GtkImage name={selected?.icon ?? 'link'} size={18} />
                        {advanced ? (
                            <GtkBox className='flex-1 gap-1'>
                                {availableLinkTypes.map((option) => (
                                    <GtkButton key={option.type} onPress={() => onSelectedTypeChange(option.type)}>
                                        <GtkLabel className={option.type === selectedType ? '' : ''}>
                                            {option.displayName}
                                        </GtkLabel>
                                    </GtkButton>
                                ))}
                            </GtkBox>
                        ) : (
                            <GtkBox className='flex-1'>
                                <GtkLabel>{selected?.displayName}</GtkLabel>
                                <GtkLabel>{selected?.description}</GtkLabel>
                            </GtkBox>
                        )}
                    </GtkBox>
                    {!advanced ? (
                        <GtkButton onPress={() => setAdvanced(true)}>
                            <GtkLabel>Options</GtkLabel>
                        </GtkButton>
                    ) : null}
                </GtkBox>

                {advanced ? (
                    <GtkBox className='ml-7 gap-2 self-stretch'>
                        <GtkEntry
                            value={password}
                            onChangeText={onPasswordChange}
                            placeholder='Password'
                            secureTextEntry
                            className='min-h-[34px] w-full rounded-[9px] bg-[color-mix(in_srgb,var(--color-window-fg-color)_10%,transparent)] px-[9px] text-[13.5px] text-window-fg-color'
                        />
                        {passwordError ? <GtkLabel>{passwordError}</GtkLabel> : null}
                        <GtkEntry
                            value={expiry}
                            onChangeText={onExpiryChange}
                            placeholder='Expiration date (YYYY-MM-DD)'
                            className='min-h-[34px] w-full rounded-[9px] bg-[color-mix(in_srgb,var(--color-window-fg-color)_10%,transparent)] px-[9px] text-[13.5px] text-window-fg-color'
                        />
                    </GtkBox>
                ) : password ? (
                    <GtkLabel className='ml-7'>Password: {password}</GtkLabel>
                ) : null}

                <GtkBox className='mt-4 flex-row justify-end gap-2'>
                    <GtkButton
                        testID={resourceCount > 1 ? 'Copy links' : 'Copy link'}
                        variant='suggested-action'
                        disabled={confirmDisabled}
                        onPress={() => onConfirm()}
                    >
                        <GtkLabel>{resourceCount > 1 ? 'Copy links' : 'Copy link'}</GtkLabel>
                    </GtkButton>
                    {password ? (
                        <GtkButton
                            variant='flat'
                            disabled={confirmDisabled}
                            onPress={() => onConfirm({copyPassword: true})}
                        >
                            <GtkLabel>+ password</GtkLabel>
                        </GtkButton>
                    ) : null}
                </GtkBox>
            </GtkBox>
        </AdwDialog>
    );
}
