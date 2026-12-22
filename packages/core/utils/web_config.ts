import {useState} from 'react';
import {distinctUntilChanged} from 'rxjs/operators';

import useDidMount from '@plaatfm/ui/useDidMount';
import {getWebConfigSubject, type WebConfigState} from '@plaatfm/core/utils/web_config_store';

/**
 * Narrows the whole state by value before `setState`, the shape of
 * refs/mattermost-mobile/app/hooks/fetching_thread.ts with the server as the
 * hook's selector parameter.
 */
export const useWebConfig = (serverUrl: string) => {
    const subject = getWebConfigSubject(serverUrl);
    const [state, setState] = useState<WebConfigState>(subject.value);

    useDidMount(() => {
        const sub = subject
            .pipe(
                distinctUntilChanged(
                    (a, b) => a.yjsServerUrl === b.yjsServerUrl && a.copilotRuntimeUrl === b.copilotRuntimeUrl,
                ),
            )
            .subscribe(setState);
        return () => sub.unsubscribe();
    });

    return state;
};
