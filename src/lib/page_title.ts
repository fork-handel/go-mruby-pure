/**
 * The browser tab title, as a pure function of the route.
 *
 * Expensify sets this per page (its `useDocumentTitle` hook, called from
 * each focused screen, with `CONFIG.SITE_TITLE` as the fallback). This app
 * has ~90 routes and no per-screen titles anywhere, so the route itself is
 * the title: the root layout applies `titleForPath(pathname)` on every
 * navigation, and a screen that knows better (an open file's name) overrides
 * it with `useDocumentTitle`. Mattermost-mobile is the cautionary version:
 * it sets navigation titles for the native header and never touches
 * `document.title` at all, so its web tabs are all blank.
 */

export const SITE_TITLE = 'plaat.fm';

/** Segments whose slug does not humanise to the label the app itself uses. */
const SEGMENT_LABELS: Record<string, string> = {
    'access-denied': 'Access denied',
    'admin-settings': 'Admin settings',
    login: 'Log in',
    'open-cloud-mesh': 'Open Cloud Mesh',
    'via-link': 'Shared via link',
    'web-oidc-callback': 'Signing in',
    'with-me': 'Shared with me',
    'with-others': 'Shared with others',
};

function decode(segment: string): string {
    try {
        return decodeURIComponent(segment);
    } catch {
        return segment;
    }
}

/**
 * One path segment as a title: a slug becomes words ("with-me" handled
 * above, anything else de-dashed and capitalised), a real name is kept
 * verbatim -- a folder called "My Docs" or a file called "report.pdf"
 * must not be rewritten.
 */
function humanise(segment: string): string {
    const decoded = decode(segment);
    if (decoded.includes('.')) {
        return decoded;
    }
    const words = decoded.replace(/[-_]+/g, ' ').trim();
    return words ? words.charAt(0).toUpperCase() + words.slice(1) : words;
}

function segmentsOf(pathname: string): string[] {
    return pathname
        .split('?')[0]
        .split('#')[0]
        .split('/')
        .filter((s) => s !== '' && s !== 'index')
        .map(decode);
}

/** The page-specific part of the title for a route, e.g. "Trash". */
function pageForPath(pathname: string): string | undefined {
    const seg = segmentsOf(pathname);
    const [first, second] = seg;
    const last = seg[seg.length - 1];
    if (!first) {
        return undefined;
    }

    // The interesting segment is the place, not the section: a folder in a
    // space, an item behind a public link, the file being previewed.
    if (
        (first === 'files' && (second === 'spaces' || second === 'link')) ||
        first === 'preview' ||
        ((first === 'o' || first === 's') && seg.length > 2)
    ) {
        return humanise(last);
    }
    if (first === 'files' && second === 'shares') {
        return firstLabel(seg[2]) ?? 'Shares';
    }
    if (first === 'files' && second === 'trash') {
        return seg.length > 2 ? humanise(last) : 'Trash';
    }
    if (first === 'search' || (first === 'files' && second === 'search')) {
        return 'Search';
    }
    if (first === 'a' && second) {
        // A regular app under /a/<appId>[/<view>].
        return seg[2] ? `${humanise(seg[2])} · ${humanise(second)}` : humanise(second);
    }
    if (first === 'f') {
        // An opaque file id; AppWrapper replaces this with the file's name.
        return 'File';
    }
    if (first === 'files') {
        return second ? firstLabel(second) : 'Files';
    }
    if (first === 'admin-settings') {
        return second ? firstLabel(second) : 'Admin settings';
    }
    if (first === 'account') {
        return second ? firstLabel(second) : 'Account';
    }

    return firstLabel(last);
}

function firstLabel(segment: string | undefined): string | undefined {
    if (!segment) {
        return undefined;
    }
    return SEGMENT_LABELS[segment] ?? humanise(segment);
}

/** The full `document.title` for a route: "Trash · plaat.fm". */
export function titleForPath(pathname: string): string {
    return documentTitleForPage(pageForPath(pathname));
}

/** The full `document.title` for a page that knows its own name. */
export function documentTitleForPage(page: string | null | undefined): string {
    const trimmed = page?.trim();
    return trimmed ? `${trimmed} · ${SITE_TITLE}` : SITE_TITLE;
}
