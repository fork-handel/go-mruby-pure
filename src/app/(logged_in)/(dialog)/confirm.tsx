import ConfirmDialog from '@/components/dialogs/ConfirmDialog';
import {useFormRequest, type Submission} from '@/hooks/form_request';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {navigateBack} from '@plaatfm/core/utils/navigation';

/**
 * Asks a yes/no question, and on yes sends one request. Everything it needs is in the route params,
 * which is what lets a menu item open it with plain `file.navigate` config.
 */
export default function Confirm() {
    const {message, confirmLabel, destructive, action, args, succeeded} = usePropsFromParams<{
        message: string;
        confirmLabel?: string;
        destructive?: boolean;
        action: string;
        args?: unknown[];
        failed?: string;
        succeeded?: string;
    }>();
    const request = useFormRequest();
    const submission: Submission = [action, args ?? []];

    return (
        <ConfirmDialog
            heading={message}
            confirmLabel={confirmLabel}
            destructive={destructive}
            saving={request.saving}
            error={request.error}
            onSubmit={() => void request.send([submission], succeeded)}
            onCancel={() => void navigateBack()}
        />
    );
}
