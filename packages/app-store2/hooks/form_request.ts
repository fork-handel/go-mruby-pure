import {useCallback, useReducer} from 'react';
import {router} from 'expo-router';

type RequestState = {saving: boolean; error: string};
type RequestAction =
    | {type: 'start'}
    | {type: 'complete'}
    | {
          type: 'failure';
          error: string;
      };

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

const errorMessage = (e: unknown) => (e instanceof Error ? e.message : String(e));

/**
 * The request a dialog makes when submitted: start, then fail (the message shows in the dialog and
 * the dialog stays open) or complete (the dialog closes).
 */
export function useFormRequest() {
    const [state, dispatch] = useReducer(reduce, {saving: false, error: ''});

    const start = useCallback(() => dispatch({type: 'start'}), []);
    const fail = useCallback((error: unknown) => dispatch({type: 'failure', error: errorMessage(error)}), []);
    const complete = useCallback(() => {
        dispatch({type: 'complete'});
        if (router.canGoBack()) router.back();
    }, []);

    /** Runs the request: an error fails the form, otherwise it completes and the dialog closes. */
    const send = useCallback(
        async (run: () => Promise<unknown>) => {
            start();
            try {
                const result = await run();
                complete();
                return result;
            } catch (error) {
                fail(error);
                return undefined;
            }
        },
        [start, fail, complete],
    );

    return {...state, start, fail, complete, send};
}
