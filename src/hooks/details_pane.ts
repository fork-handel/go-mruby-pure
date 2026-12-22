import {useState} from 'react';
import {distinctUntilChanged, map} from 'rxjs';

import useDidMount from '@plaatfm/ui/useDidMount';
import {getDetailsPane, observeDetailsPane} from '@plaatfm/core/store/details_pane_store';

/**
 * The node the active screen registered for the details pane. The store is a
 * whole-state subject but this consumer only renders the node, so it narrows
 * before `setState` (specs/10 §2).
 */
export const useDetailsPaneSidebar = () => {
    const [sidebar, setSidebar] = useState(() => getDetailsPane().node);

    useDidMount(() => {
        const sub = observeDetailsPane()
            .pipe(
                map((state) => state.node),
                distinctUntilChanged(),
            )
            .subscribe(setSidebar);
        return () => sub.unsubscribe();
    });

    return sidebar;
};
