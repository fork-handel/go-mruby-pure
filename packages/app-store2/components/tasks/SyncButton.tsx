import GtkButton from '@plaatfm/ui/GtkButton';
import GtkImage from '@plaatfm/ui/GtkImage';
import GtkLabel from '@plaatfm/ui/GtkLabel';

/** Sync affordance (Planify Widgets/SyncButton): spinning/refresh icon + label; the state text comes from the caller. */
export function SyncButton({syncing = false, label, onSync}: {syncing?: boolean; label?: string; onSync?: () => void}) {
    return (
        <GtkButton variant='flat' accessibilityLabel='Sync now' onPress={onSync}>
            <GtkImage name='refresh-cw' size={16} />
            <GtkLabel>{label ?? (syncing ? 'Syncing…' : 'Sync')}</GtkLabel>
        </GtkButton>
    );
}
