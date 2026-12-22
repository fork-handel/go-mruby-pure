import {useState} from 'react';
import {distinctUntilChanged} from 'rxjs/operators';

import useDidMount from '@plaatfm/ui/useDidMount';
import {getAbilitiesSubject, type AbilitiesState} from '@plaatfm/core/store/abilities_store';

const sameAbilities = (a: AbilitiesState, b: AbilitiesState) =>
    a.permissions === b.permissions && a.rules === b.rules && a.roleId === b.roleId && a.roleName === b.roleName;

/**
 * Narrows by value before `setState`, the shape of
 * refs/mattermost-mobile/app/hooks/teams_loading.ts with `serverUrl` as the
 * selector parameter.
 */
export const useAbilities = (serverUrl: string) => {
    const subject = getAbilitiesSubject(serverUrl);
    const [state, setState] = useState<AbilitiesState>(subject.value);

    useDidMount(() => {
        const sub = subject.pipe(distinctUntilChanged(sameAbilities)).subscribe(setState);
        return () => sub.unsubscribe();
    });

    return state;
};
