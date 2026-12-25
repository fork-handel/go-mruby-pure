import {SITE_TITLE} from '@/lib/page_title';

/**
 * Set the browser tab title, falling back to the site title -- the static
 * `<title>` in public/index.html covers the time before this bundle loads;
 * this covers every navigation after it.
 */
export function setPageTitle(title: string): void {
    if (typeof document === 'undefined') {
        return;
    }
    document.title = title || SITE_TITLE;
}
