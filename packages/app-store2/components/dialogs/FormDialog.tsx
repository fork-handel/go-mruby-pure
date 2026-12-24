import type {ReactNode} from 'react';
import AdwAlertDialog from '@plaatfm/ui/AdwAlertDialog';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkLabel from '@plaatfm/ui/GtkLabel';

export type FormDialogProps = {
    heading: string;
    body?: string;
    children?: ReactNode;
    confirmLabel?: string;
    destructive?: boolean;
    /** The cheap gate on the confirm button (something typed, something changed). Validation runs on submit. */
    canSave?: boolean;
    saving?: boolean;
    /** The request's failure, shown under the fields. */
    error?: string;
    /** Drops Cancel for a dialog that only acknowledges; Escape then answers with the confirm button. */
    cancelable?: boolean;
    cancelLabel?: string;
    /** Further choices between Cancel and confirm, each answered immediately. */
    alternates?: {label: string; destructive?: boolean; onPress: () => void}[];
    onSubmit: () => void;
    onCancel: () => void;
};

/**
 * The presentational half of every dialog: an AdwAlertDialog with a heading, an optional body, the
 * fields, an error line, and Cancel / confirm. It holds no state and makes no requests; the route
 * that renders it owns the values, the validation and the submit.
 */
export default function FormDialog({
    heading,
    body,
    children,
    confirmLabel = 'OK',
    destructive = false,
    canSave = true,
    saving = false,
    error,
    cancelable = true,
    cancelLabel = 'Cancel',
    alternates = [],
    onSubmit,
    onCancel,
}: FormDialogProps) {
    return (
        <AdwAlertDialog
            heading={heading}
            body={body}
            closeResponse={cancelable ? 'cancel' : 'confirm'}
            onResponse={(id) => {
                if (id === 'cancel') return onCancel();
                if (id.startsWith('alt-')) {
                    return alternates[Number(id.slice(4))].onPress();
                }
                onSubmit();
            }}
            responses={[
                ...(cancelable ? [{id: 'cancel', label: cancelLabel}] : []),
                ...alternates.map((alt, i) => ({
                    id: `alt-${i}`,
                    label: alt.label,
                    appearance: alt.destructive ? ('destructive' as const) : ('default' as const),
                })),
                {
                    id: 'confirm',
                    label: confirmLabel,
                    appearance: destructive ? 'destructive' : 'suggested',
                    enabled: canSave && !saving,
                } as const,
            ]}
        >
            {children || error ? (
                <GtkBox className='w-full gap-2 self-stretch'>
                    {children}
                    {error ? (
                        <GtkLabel testID='Error' className='px-3 text-[12.5px] text-destructive-color'>
                            {error}
                        </GtkLabel>
                    ) : null}
                </GtkBox>
            ) : undefined}
        </AdwAlertDialog>
    );
}
