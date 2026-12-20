import type {ReactNode} from 'react';
import AdwDialog from '@/components/adw/AdwDialog';
import GtkBox from '@/components/adw/GtkBox';
import GtkButton from '@/components/adw/GtkButton';
import GtkLabel from '@/components/adw/GtkLabel';
import {cn} from '@/lib/cn';
import {alertDialog} from '@/components/adw/gtk';

export type ResponseAppearance = 'default' | 'suggested' | 'destructive';
export type AlertResponse = {id: string; label: string; appearance?: ResponseAppearance; enabled?: boolean};
export type AdwAlertDialogProps = {
    heading?: ReactNode;
    body?: ReactNode;
    children?: ReactNode;
    responses: AlertResponse[];
    closeResponse?: string;
    onResponse: (id: string) => void;
    className?: string;
};
export {alertDialog};

const APPEARANCE_TO_VARIANT = {
    default: 'default',
    suggested: 'suggested-action',
    destructive: 'destructive-action',
} as const;

export default function AdwAlertDialog({
    heading,
    body,
    children,
    responses,
    closeResponse,
    onResponse,
    className,
}: AdwAlertDialogProps) {
    const short = !body && !children;
    // Adwaita switches to vertical "compact" layout when horizontal responses don't fit
    // (adw-alert-dialog.c: wide_nat > width && !is_short). RN can't measure, so use a
    // conservative heuristic: stack when labels clearly won't fit the 360px dialog.
    const totalLabel = responses.reduce((n, r) => n + r.label.length, 0);
    const compact =
        responses.length > 3 ||
        responses.some((r) => r.label.length > 12) ||
        (responses.length >= 2 && totalLabel > 18);
    const styles = alertDialog({short, compact, tight: !!heading && !!body});
    return (
        <AdwDialog
            onClose={() => closeResponse && onResponse(closeResponse)}
            canClose={!!closeResponse}
            contentWidth={360}
            className={cn(styles.sheet(), className)}
        >
            <GtkBox className={styles.messageArea()}>
                {heading ? <GtkLabel className={styles.heading()}>{heading}</GtkLabel> : null}
                {body ? <GtkLabel className={styles.body()}>{body}</GtkLabel> : null}
                {children ? <GtkBox className={styles.child()}>{children}</GtkBox> : null}
            </GtkBox>
            <GtkBox className={styles.responseArea()}>
                {responses.map((item) => {
                    const disabled = item.enabled === false;
                    const appearance = item.appearance ?? 'default';
                    const tone = alertDialog({short, compact, appearance, disabled});
                    return (
                        <GtkButton
                            key={item.id}
                            testID={item.label}
                            accessibilityRole='button'
                            accessibilityLabel={item.label}
                            variant={APPEARANCE_TO_VARIANT[appearance]}
                            disabled={disabled}
                            onPress={() => onResponse(item.id)}
                            className={tone.response()}
                        >
                            <GtkLabel className={tone.responseLabel()}>{item.label}</GtkLabel>
                        </GtkButton>
                    );
                })}
            </GtkBox>
        </AdwDialog>
    );
}
