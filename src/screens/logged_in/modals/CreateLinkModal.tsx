import AdwComboRow from '@plaatfm/ui/AdwComboRow';
import type {IconName} from '@plaatfm/ui/GtkImage';
import DialogEntry from '@/components/dialogs/DialogEntry';
import DialogFields from '@/components/dialogs/DialogFields';
import FormDialog from '@/components/dialogs/FormDialog';
import type {FormErrors} from '@/hooks/form_state';

export type CreateLinkValues = {type: string; password: string; expiry: string};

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
 * - The link type is a combo row, not `LinkRoleDropdown.vue`.
 * - No `usePasswordPolicyService` — the password is a plain entry row with no strength check or
 *   generator button; a rejection is whatever `onConfirm` throws.
 * - Expiry is a plain `YYYY-MM-DD` text input (see DatePickerModal.tsx for
 *   why — no date-picker library).
 * - No embed-mode branch (`postMessage`), and no "+ password" copy button.
 */
export default function CreateLinkModal({
    values,
    errors,
    resourceCount,
    availableLinkTypes,
    saving,
    error,
    onChange,
    onSubmit,
    onCancel,
}: {
    values: CreateLinkValues;
    errors: FormErrors<CreateLinkValues>;
    resourceCount: number;
    availableLinkTypes: LinkTypeOption[];
    saving: boolean;
    error: string;
    onChange: <K extends keyof CreateLinkValues>(key: K, value: CreateLinkValues[K]) => void;
    onSubmit: () => void;
    onCancel: () => void;
}) {
    const selected = availableLinkTypes.find((t) => t.type === values.type) ?? availableLinkTypes[0];

    return (
        <FormDialog
            heading='Share link'
            confirmLabel={resourceCount > 1 ? 'Copy links' : 'Copy link'}
            saving={saving}
            error={error}
            onSubmit={onSubmit}
            onCancel={onCancel}
        >
            <DialogFields onSubmit={onSubmit}>
                <AdwComboRow
                    title='Link type'
                    subtitle={selected?.description}
                    options={availableLinkTypes.map((t) => ({id: t.type, label: t.displayName}))}
                    selectedId={selected?.type}
                    onSelect={(type) => onChange('type', type)}
                />
                <DialogEntry
                    secure
                    title='Password'
                    value={values.password}
                    onChangeText={(v) => onChange('password', v)}
                    error={errors.password}
                />
                <DialogEntry
                    title='Expiration date'
                    value={values.expiry}
                    onChangeText={(v) => onChange('expiry', v)}
                    placeholder='YYYY-MM-DD'
                    error={errors.expiry}
                />
            </DialogFields>
        </FormDialog>
    );
}
