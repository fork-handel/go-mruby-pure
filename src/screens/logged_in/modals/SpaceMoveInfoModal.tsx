import ConfirmDialog from '@/components/dialogs/ConfirmDialog';

/**
 * Port of web-pkg/src/components/Modals/SpaceMoveInfoModal.vue: shown when a move would cross
 * spaces (not supported server-side) -- offers a copy instead.
 */
export default function SpaceMoveInfoModal({onCopy, onCancel}: {onCopy: () => void; onCancel: () => void}) {
    return (
        <ConfirmDialog
            heading='Move between spaces?'
            body='Moving files from one space to another is not possible. Do you want to copy instead? Links and shares of the original file are not copied.'
            confirmLabel='Copy'
            onSubmit={onCopy}
            onCancel={onCancel}
        />
    );
}
