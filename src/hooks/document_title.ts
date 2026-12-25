import {usePathname} from 'expo-router';
import {useEffect} from 'react';

import {documentTitleForPage, titleForPath} from '@/lib/page_title';
import {setPageTitle} from '@/lib/set_page_title';

/**
 * Override the route-derived tab title with a name the screen knows --
 * an open file's name, the way Expensify's ReportHeader sets the chat
 * title. While the name is unknown the route title stands, and leaving
 * the screen hands the tab back to it.
 */
export function useDocumentTitle(page: string | null | undefined): void {
    const pathname = usePathname();

    useEffect(() => {
        if (!page?.trim()) {
            return undefined;
        }
        setPageTitle(documentTitleForPage(page));
        return () => setPageTitle(titleForPath(pathname));
    }, [page, pathname]);
}
