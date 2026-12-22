import {
  APP_RUNTIME_HEADER_LEFT,
  APP_SEARCH_PROVIDER,
} from "@plaatfm/extension-system/extension-points";
import { FILES_SEARCH, SEARCH_SEARCH_BAR } from "@plaatfm/core/constants";
import GlobalSearchBar from "@/components/shell/topbar/GlobalSearchBar";
import { registerExtension, type Extension } from "@plaatfm/extension-system/extension-types";
import DatabaseManager from "@plaatfm/core/database/manager";
import {searchFiles} from "@plaatfm/core/commands/remote/search";
import type {SearchResult} from "@plaatfm/core/client/rest/search";


/**
 * Registered by this file:
 *
 * com.github.opencloud-eu.web.files.search       search           app.search.provider
 * com.github.opencloud-eu.web.search.search-bar  customComponent  app.runtime.header.left
 */

/**
 * Ported from the `SDKSearch` registration in web-app-files/src/extensions.ts
 * (FILES_SEARCH, backed by web-app-files/src/search).
 *
 * The underlying REST call is a per-server Client instance method behind the
 * `searchFiles` action, not a free function — this provider is a module-level
 * extension (not a React component) so it resolves the active server URL via
 * DatabaseManager directly instead of useServerUrl().
 */
export const searchExtensions: Extension[] = [
  {
    id: FILES_SEARCH,
    type: "search",
    extensionPointIds: [APP_SEARCH_PROVIDER],
    searchProvider: {
      id: "files.sdk",
      displayName: "Files",
      available: true,
      search: async (term, limit, signal) => {
        const serverUrl = await DatabaseManager.getActiveServerUrl();
        if (!serverUrl) {
          return {resources: [], totalResults: null} satisfies SearchResult;
        }
        try {
          const {result, error} = await searchFiles(serverUrl, term, limit);
          if (error || !result) {
            return {resources: [], totalResults: null} satisfies SearchResult;
          }
          if (signal?.aborted) {
            return {resources: [], totalResults: null} satisfies SearchResult;
          }
          return result;
        } catch {
          return {resources: [], totalResults: null} satisfies SearchResult;
        }
      },
    },
  },
  /**
   * web-app-search/src/extensions.ts: the search app puts its own search bar
   * in the top bar's centre slot. It used to be registered inline in
   * app/_layout.tsx under an invented id.
   */
  {
    id: SEARCH_SEARCH_BAR,
    type: "customComponent",
    extensionPointIds: [APP_RUNTIME_HEADER_LEFT],
    render: GlobalSearchBar,
  },
];

export function registerSearchProvider() {
  return registerExtension(...searchExtensions);
}
