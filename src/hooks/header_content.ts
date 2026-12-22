import {useState} from 'react';
import {distinctUntilChanged} from 'rxjs/operators';

import useDidMount from '@plaatfm/ui/useDidMount';
import {getHeaderContent, observeHeaderContent, type HeaderContent} from '@plaatfm/core/store/header_content_store';

/** Content is republished with fresh elements on every screen render, so
 *  compare the fields: an unchanged header should not re-render. */
const sameContent = (a: HeaderContent, b: HeaderContent) =>
    a.resourceName === b.resourceName &&
    a.subtitle === b.subtitle &&
    a.tools === b.tools &&
    a.mainActions === b.mainActions &&
    a.menuActions === b.menuActions;

export const useHeaderContent = () => {
    const [content, setContent] = useState<HeaderContent>(getHeaderContent);

    useDidMount(() => {
        const sub = observeHeaderContent().pipe(distinctUntilChanged(sameContent)).subscribe(setContent);
        return () => sub.unsubscribe();
    });

    return content;
};
