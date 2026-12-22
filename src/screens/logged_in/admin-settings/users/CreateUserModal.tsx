import {useState} from 'react';
import AdwAlertDialog from '@plaatfm/ui/AdwAlertDialog';
import GtkEntry from '@plaatfm/ui/GtkEntry';
import {createUser, fetchUserByUsername} from '@/commands/remote/user';
import {useServerUrl} from '@/context/server';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkLabel from '@plaatfm/ui/GtkLabel';

type FormState = {
    onPremisesSamAccountName: string;
    displayName: string;
    mail: string;
    password: string;
};

/** Shared with sidebar/EditPanel.tsx: oc-text-input's label + error-message layout. */
export function FormField({
    label,
    value,
    onChangeText,
    onBlur,
    secureTextEntry,
    keyboardType,
    autoCapitalize = 'sentences',
    errorMessage,
    readOnly = false,
    placeholder,
    testID,
    accessibilityLabel,
}: {
    label: string;
    value: string;
    onChangeText?: (value: string) => void;
    onBlur?: () => void;
    secureTextEntry?: boolean;
    keyboardType?: 'email-address' | 'default';
    autoCapitalize?: 'none' | 'sentences';
    errorMessage?: string;
    readOnly?: boolean;
    placeholder?: string;
    /** The entry; its error is `<testID>.error`. */
    testID?: string;
    accessibilityLabel?: string;
}) {
    return (
        <GtkBox className='mb-2'>
            <GtkLabel className='mb-1'>{label} *</GtkLabel>
            <GtkEntry
                testID={testID}
                accessibilityLabel={accessibilityLabel ?? label}
                value={value}
                onChangeText={onChangeText}
                onBlur={onBlur}
                editable={!readOnly}
                secureTextEntry={secureTextEntry}
                keyboardType={keyboardType}
                autoCapitalize={autoCapitalize}
                placeholder={placeholder}
                className={`rounded-lg border px-3 py-2 text-role-on-surface ${
                    errorMessage ? '' : ''
                } ${readOnly ? '' : ''}`}
            />
            {errorMessage ? (
                <GtkLabel testID={testID ? `${testID}.error` : undefined} className='mt-1'>
                    {errorMessage}
                </GtkLabel>
            ) : null}
        </GtkBox>
    );
}

/** The admin dialog chrome shared by users/groups modals: `AdwAlertDialog` with Cancel/confirm responses. */
export function ModalCard({
    title,
    onClose,
    onConfirm,
    confirmLabel = 'Create',
    confirmDisabled = false,
    confirmTestID,
    children,
}: {
    title: string;
    onClose: () => void;
    onConfirm: () => void;
    confirmLabel?: string;
    confirmDisabled?: boolean;
    confirmTestID?: string;
    children: React.ReactNode;
}) {
    return (
        <AdwAlertDialog
            heading={title}
            closeResponse='cancel'
            onResponse={(id) => {
                if (id === 'cancel') return onClose();
                onConfirm();
            }}
            responses={[
                {id: 'cancel', label: 'Cancel'},
                {id: 'confirm', label: confirmLabel, appearance: 'suggested', enabled: !confirmDisabled},
            ]}
        >
            <GtkBox className='w-full gap-2 self-stretch'>{children}</GtkBox>
        </AdwAlertDialog>
    );
}

const USERNAME_PATTERN =
    /^[a-zA-Z_][a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]*(@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*)*$/;
// ponytail: RFC-lite check, no email-validator dep in this repo (see ContactCreateForm.tsx precedent).
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function validateUserName(name: string, getUser: (id: string) => Promise<unknown>): Promise<string | undefined> {
    const trimmed = name.trim();
    if (trimmed === '') return 'User name cannot be empty';
    if (/\s/.test(name)) return 'User name cannot contain white spaces';
    if (name.length > 255) return 'User name cannot exceed 255 characters';
    if (!USERNAME_PATTERN.test(name)) return 'User name cannot contain special characters';
    if (!isNaN(parseInt(name[0], 10))) return 'User name cannot start with a number';
    try {
        await getUser(name);
        return `User "${name}" already exists`;
    } catch {
        return undefined;
    }
}

function validateDisplayName(name: string): string | undefined {
    if (name.trim() === '') return 'First and last name cannot be empty';
    if (name.length > 255) return 'First and last name cannot exceed 255 characters';
    return undefined;
}

function validateEmail(mail: string): string | undefined {
    if (!EMAIL_PATTERN.test(mail)) return 'Please enter a valid email';
    return undefined;
}

function validatePassword(password: string): string | undefined {
    if (password.trim() === '') return 'Password cannot be empty';
    return undefined;
}

const EMPTY: FormState = {onPremisesSamAccountName: '', displayName: '', mail: '', password: ''};

/** CreateUserModal.vue. */
export default function CreateUserModal({
    onClose,
    onCreated,
    onError,
}: {
    onClose: () => void;
    onCreated: (userId: string) => void;
    onError: (error: unknown) => void;
}) {
    const serverUrl = useServerUrl();
    const [form, setForm] = useState<FormState>(EMPTY);
    const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
    const [submitting, setSubmitting] = useState(false);

    function update<K extends keyof FormState>(key: K, value: FormState[K]) {
        setForm((prev) => ({...prev, [key]: value}));
    }

    function close() {
        setForm(EMPTY);
        setErrors({});
        onClose();
    }

    async function confirm() {
        const [userNameError, displayNameError, emailError, passwordError] = await Promise.all([
            validateUserName(form.onPremisesSamAccountName, (id) =>
                fetchUserByUsername(serverUrl, id).then((r) => {
                    if (r.error) throw r.error;
                    return r.user;
                }),
            ),
            Promise.resolve(validateDisplayName(form.displayName)),
            Promise.resolve(validateEmail(form.mail)),
            Promise.resolve(validatePassword(form.password)),
        ]);
        const nextErrors = {
            onPremisesSamAccountName: userNameError,
            displayName: displayNameError,
            mail: emailError,
            password: passwordError,
        };
        setErrors(nextErrors);
        if (Object.values(nextErrors).some(Boolean)) return;

        setSubmitting(true);
        try {
            const {user: created, error} = await createUser(serverUrl, {
                onPremisesSamAccountName: form.onPremisesSamAccountName,
                displayName: form.displayName,
                mail: form.mail,
                passwordProfile: {password: form.password},
            });
            if (error || !created) throw error ?? new Error('Failed to create user');
            onCreated(created.id!);
            close();
        } catch (error) {
            onError(error);
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <ModalCard
            title='Create user'
            onClose={close}
            onConfirm={confirm}
            confirmTestID='Create'
            confirmDisabled={submitting}
        >
            <FormField
                label='User name'
                accessibilityLabel='username'
                testID='username'
                value={form.onPremisesSamAccountName}
                onChangeText={(v) => update('onPremisesSamAccountName', v)}
                autoCapitalize='none'
                errorMessage={errors.onPremisesSamAccountName}
            />
            <FormField
                label='First and last name'
                accessibilityLabel='display name'
                testID='display name'
                value={form.displayName}
                onChangeText={(v) => update('displayName', v)}
                errorMessage={errors.displayName}
            />
            <FormField
                label='Email'
                accessibilityLabel='email'
                testID='email'
                value={form.mail}
                onChangeText={(v) => update('mail', v)}
                keyboardType='email-address'
                autoCapitalize='none'
                errorMessage={errors.mail}
            />
            <FormField
                label='Password'
                accessibilityLabel='password'
                testID='password'
                value={form.password}
                onChangeText={(v) => update('password', v)}
                secureTextEntry
                autoCapitalize='none'
                errorMessage={errors.password}
            />
        </ModalCard>
    );
}
