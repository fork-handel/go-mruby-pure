import AdwStatusPage from '@plaatfm/ui/AdwStatusPage';

/**
 * FilesDrop.vue is reached with a public-link token (`/s/{token}`-style route
 * in web); there's nothing to upload to without one. The real screen is
 * `[token].tsx` — this bare `/files/upload` is just the "no link" fallback.
 */
export default function Upload() {
    return <AdwStatusPage icon='link' title='This upload link is missing its token.' />;
}
