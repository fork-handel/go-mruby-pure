import AdwAlertDialog from '@/components/adw/AdwAlertDialog';

/**
 * The log-out confirmation, shared by the user menu and the bottom of
 * Preferences -- signing out is reachable from both, and it is the same
 * question either way. Destructive, because it ends the session.
 */
export default function SignOutConfirm({onClose, onSignOut}: {onClose: () => void; onSignOut: () => void}) {
    return (
        <AdwAlertDialog
            heading='Log Out?'
            body='Are you sure you want to log out?'
            closeResponse='cancel'
            onResponse={(id) => {
                if (id === 'cancel') return onClose();
                onSignOut();
                onClose();
            }}
            responses={[
                {id: 'cancel', label: 'Cancel'},
                {id: 'logout', label: 'Log Out', appearance: 'destructive'},
            ]}
        />
    );
}
