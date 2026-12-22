import {useCallback, useState} from 'react';

import type {SearchResult} from '@plaatfm/core/client/rest/search';
import {APP_SEARCH_PROVIDER} from '@plaatfm/extension-system/extension-points';
import {useExtensionPoint} from '@/extensions/points';

/**
 * Search is an imperative action + local component state, not a cached query.
 * mattermost-mobile treats live search the same way (plain action -> setState),
 * and search results are transient (refetched per term), not server state to
 * cache by query key. The selected backend is the first available
 * `app.search.provider` extension (files.sdk / WebDAV REPORT today).
 */
export function useSearch() {
    const {search: providers} = useExtensionPoint(APP_SEARCH_PROVIDER);
    const [data, setData] = useState<SearchResult | undefined>(undefined);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<unknown>(undefined);

    const search = useCallback(
        async (term: string, limit = 30, signal?: AbortSignal) => {
            const provider = providers.find((p) => p.available);
            if (!provider || !term.trim()) {
                setData(undefined);
                setError(undefined);
                setIsLoading(false);
                return;
            }
            setIsLoading(true);
            setError(undefined);
            try {
                const result = await (provider.search(term, limit, signal) as Promise<SearchResult>);
                if (!signal?.aborted) {
                    setData(result);
                }
            } catch (e) {
                if (!signal?.aborted) {
                    setData(undefined);
                    setError(e);
                }
            } finally {
                if (!signal?.aborted) {
                    setIsLoading(false);
                }
            }
        },
        [providers],
    );

    return {data, isLoading, error, search};
}

export default useSearch;
