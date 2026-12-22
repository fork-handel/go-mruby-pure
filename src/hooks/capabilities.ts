import {useState} from 'react';
import {distinctUntilChanged} from 'rxjs/operators';

import useDidMount from '@plaatfm/ui/useDidMount';
import {getCapabilitiesSubject, type CapabilitiesState} from '@plaatfm/core/store/capabilities_store';

/**
 * Narrows by value before `setState`, the shape of
 * refs/mattermost-mobile/app/hooks/teams_loading.ts with `serverUrl` as the
 * selector parameter.
 */
export const useCapabilities = (serverUrl: string) => {
    const subject = getCapabilitiesSubject(serverUrl);
    const [state, setState] = useState<CapabilitiesState>(subject.value);

    useDidMount(() => {
        const sub = subject
            .pipe(distinctUntilChanged((a, b) => a.capabilities === b.capabilities && a.version === b.version))
            .subscribe(setState);
        return () => sub.unsubscribe();
    });

    return state;
};
