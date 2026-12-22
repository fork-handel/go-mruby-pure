import {useState} from 'react';
import {of as of$} from 'rxjs';
import {distinctUntilChanged, switchMap} from 'rxjs/operators';

import useDidMount from '@plaatfm/ui/useDidMount';
import {
    getActiveSelection,
    getOwnerSelection,
    observeSelectionOwners,
    type OwnerSelectionState,
    type SelectionOwner,
} from '@plaatfm/core/store/selection_store';

const EMPTY: OwnerSelectionState = {resources: [], available: []};

/**
 * Per-owner selector, same shape as
 * refs/mattermost-mobile/app/hooks/fetching_thread.ts: select this owner's
 * slice from the keyed stream, then narrow with distinctUntilChanged
 * before setState, so writes to other owners never re-render this list.
 */
export const useSelection = (owner: SelectionOwner) => {
    const [state, setState] = useState<OwnerSelectionState>(() => getOwnerSelection(owner));

    useDidMount(() => {
        const sub = observeSelectionOwners()
            .pipe(
                switchMap((s) => of$(s.owners[owner] ?? EMPTY)),
                distinctUntilChanged(),
            )
            .subscribe(setState);
        return () => sub.unsubscribe();
    });

    return state;
};

/** The focused list's selection, for chrome outside any list (header bars). */
export const useActiveSelection = () => {
    const [state, setState] = useState(() => getActiveSelection());

    useDidMount(() => {
        const sub = observeSelectionOwners()
            .pipe(
                switchMap((s) => {
                    const {resources, available} = s.owners[s.activeOwner] ?? EMPTY;
                    return of$({owner: s.activeOwner, resources, available});
                }),
                distinctUntilChanged(
                    (a, b) => a.owner === b.owner && a.resources === b.resources && a.available === b.available,
                ),
            )
            .subscribe(setState);
        return () => sub.unsubscribe();
    });

    return state;
};
