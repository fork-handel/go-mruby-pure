import ConfirmModal from '@/components/logged_in/modals/ConfirmModal';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {useSubmit} from '@/hooks/use_submit';
import {navigateBack} from '@/utils/navigation';

/**
 * Asks a yes/no question, and on yes sends one request. Everything it needs is in the route params,
 * which is what lets a menu item open it with plain `file.navigate` config.
 */
export default function Confirm() {
    const {message, confirmLabel, destructive, action, args, failed, succeeded} = usePropsFromParams<{
        message: string;
        confirmLabel?: string;
        destructive?: boolean;
        action: string;
        args?: unknown[];
        failed: string;
        succeeded?: string;
    }>();
    const submit = useSubmit();

    return (
        <ConfirmModal
            message={message}
            confirmLabel={confirmLabel}
            destructive={destructive}
            onConfirm={async () => {
                await submit([[action, args ?? []]], failed, succeeded);
            }}
            onCancel={() => void navigateBack()}
        />
    );
}
