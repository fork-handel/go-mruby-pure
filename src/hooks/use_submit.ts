import {useCallback} from 'react';
import {useExtensionBus} from '@plaatfm/extension-system/bus';
import {errorMessage} from '@/api/error';
import {showErrorMessage, showMessage} from '@/store/messages_store';
import {navigateBack} from '@/utils/navigation';

export type Submission = [action: string, args: unknown[]];

/**
 * What a dialog route does on submit: send each request in turn, report the first failure (or the
 * success message), and close the dialog. The route holds the form; the command does the work.
 */
export function useSubmit() {
    const {request} = useExtensionBus();

    return useCallback(
        async (submissions: Submission[], failed: string, succeeded?: string) => {
            let last: unknown;
            for (const [action, args] of submissions) {
                last = await request(action, args);
                const error = (last as {error?: unknown} | undefined)?.error;
                if (error) {
                    showErrorMessage({title: failed, desc: errorMessage(error)});
                    void navigateBack();
                    return last;
                }
            }
            if (succeeded) showMessage({title: succeeded});
            void navigateBack();
            return last;
        },
        [request],
    );
}
