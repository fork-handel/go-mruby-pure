import {isNotFound} from '@plaatfm/core/client/error';
import AdwStatusPage from '@plaatfm/ui/AdwStatusPage';

/**
 * web-pkg/src/components/AppTemplates/PartialViews/ErrorScreen.vue — an
 * AdwStatusPage like every other full-pane state.
 *
 * A 404 is not a fault: the thing asked for isn't there, which is the same
 * state the search list shows when nothing matched. So it gets the plain "Not
 * found" page and none of the server's text — a DAV fault is a paragraph of
 * XML, and nobody needs it to be told a folder is missing. Anything else is a
 * real error, and there the server's text is the description, never the title.
 */
export default function ErrorScreen({error}: {error: unknown}) {
    if (isNotFound(error)) {
        return <AdwStatusPage icon='search' title='Not found' />;
    }

    // Not every caller has an Error: AppWrapper's `loadingError` is a plain
    // `{ message }`, and `String()` on that is "[object Object]".
    const message =
        typeof error === 'string'
            ? error
            : typeof (error as {message?: unknown})?.message === 'string'
              ? (error as {message: string}).message
              : '';

    return <AdwStatusPage icon='triangle-alert' title='Something went wrong' description={message || undefined} />;
}
