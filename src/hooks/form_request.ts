import {useCallback, useReducer} from 'react';
import {useExtensionBus} from '@plaatfm/extension-system/bus';
import {errorMessage} from '@plaatfm/core/client/error';
import {showMessage} from '@plaatfm/core/store/messages_store';
import {navigateBack} from '@plaatfm/core/utils/navigation';

export type Submission = [action: string, args: unknown[]];

type RequestState = {saving: boolean; error: string};
type RequestAction = {type: 'start'} | {type: 'complete'} | {type: 'failure'; error: string};

const reduce = (state: RequestState, action: RequestAction): RequestState => {
    switch (action.type) {
        case 'start':
            return {saving: true, error: ''};
        case 'complete':
            return {saving: false, error: ''};
        case 'failure':
            return {saving: false, error: action.error};
        default:
            return state;
    }
};

/**
 * The request a dialog makes when submitted: start, then fail (the message shows in the dialog and
 * the dialog stays open) or complete (a toast, and the dialog closes). A container calls its remote
 * action between `start` and `fail`/`complete`, or hands `send` a list of extension requests.
 */
export function useFormRequest() {
    const {request} = useExtensionBus();
    const [state, dispatch] = useReducer(reduce, {saving: false, error: ''});

    const start = useCallback(() => dispatch({type: 'start'}), []);
    const fail = useCallback((error: unknown) => dispatch({type: 'failure', error: errorMessage(error)}), []);
    /** Ends the request without closing the dialog, for one that goes on to show a result. */
    const finish = useCallback(() => dispatch({type: 'complete'}), []);
    const complete = useCallback((succeeded?: string, warnings?: string[]) => {
        dispatch({type: 'complete'});
        // A step that failed after the thing itself was made (addSpace): say which, don't claim a clean success.
        if (warnings?.length) showMessage({title: succeeded ?? 'Done', desc: warnings.join(' '), status: 'warning'});
        else if (succeeded) showMessage({title: succeeded});
        void navigateBack();
    }, []);

    /** Sends each request in turn. The first error fails the form; otherwise it completes. */
    const send = useCallback(
        async (submissions: Submission[], succeeded?: string) => {
            start();
            let last: unknown;
            for (const [action, args] of submissions) {
                last = await request(action, args);
                const error = (last as {error?: unknown} | undefined)?.error;
                if (error) {
                    fail(error);
                    return undefined;
                }
            }
            complete(succeeded, (last as {failures?: string[]} | undefined)?.failures);
            return last;
        },
        [request, start, fail, complete],
    );

    return {...state, start, fail, finish, complete, send};
}
