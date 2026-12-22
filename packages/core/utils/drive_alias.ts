import type {Space} from '@plaatfm/core/client/domain';

type AliasedSpace = Space & {id: string; driveAlias?: string};

/**
 * Upstream's static-context personal alias (`personal/home/...`), used where
 * the actual personal space cannot be loaded (opencloud-web's
 * `fakePersonalDriveAlias`, DriveRedirect.vue). Accepted on input like the
 * bare canonical form below.
 */
export const FAKE_PERSONAL_DRIVE_ALIAS = 'personal/home';

/**
 * The drive alias the app puts in URLs it builds. The server's personal
 * drive alias is `personal/<user>` (proven live: `personal/admin`), but this
 * app's canonical personal URL form is bare `personal/...` -- the sidebar
 * href, the `(home)` index redirect and the e2e specs' addresses all use it,
 * and URLs a person pastes from this app should not embed which account they
 * were signed in as. `resolveDriveAlias` accepts both forms on the way in.
 * Project/share aliases pass through unchanged.
 */
export function toUrlDriveAlias(driveAlias: string): string {
    return driveAlias.startsWith('personal/') ? 'personal' : driveAlias;
}

function segmentsOf(alias: string): string[] {
    return alias.split('/').filter(Boolean);
}

/**
 * Resolves a `[...driveAliasAndItem]` route segment into a drive plus a path
 * inside it: the drive with the longest alias that prefixes the segments on
 * a segment boundary (opencloud-web's `matchesDriveAlias`), falling back to
 * the personal drive for bare `personal/...` addresses.
 *
 * The path is the segments after the prefix that actually matched. The
 * previous version sliced by the drive's full alias even when the match had
 * come from the bare-`personal` fallback, so `/files/spaces/personal/<folder>`
 * resolved to a garbage suffix path (`personal/<user>` is longer than
 * `personal/`) and cold-loading any non-root personal address rendered
 * "Not found" (folder/file deep links, specs/11.1-11.2).
 *
 * The logic of the deleted `useDriveAlias` hook (src/queries/useDrives.ts),
 * minus react-query: a connector passes the drives in (`observeSpaces`) and
 * the screen calls this.
 */
export function resolveDriveAlias(drives: Space[], segments: string[]) {
    const aliased = drives as AliasedSpace[];

    const drive = aliased
        .filter((d) => {
            if (!d.driveAlias) {
                return false;
            }
            const aliasSegments = segmentsOf(d.driveAlias);
            return (
                aliasSegments.length <= segments.length && aliasSegments.every((segment, i) => segment === segments[i])
            );
        })
        .sort((a, b) => (b.driveAlias?.length ?? 0) - (a.driveAlias?.length ?? 0))[0];

    if (drive?.driveAlias) {
        const rest = segments.slice(segmentsOf(drive.driveAlias).length);
        return {drive, path: rest.length ? `/${rest.join('/')}` : '/'};
    }

    if (segments[0] === 'personal') {
        const personal = aliased.find((d) => d.driveType === 'personal');
        if (personal) {
            const rest = segments.slice(segments[1] === 'home' ? 2 : 1);
            return {drive: personal, path: rest.length ? `/${rest.join('/')}` : '/'};
        }
    }

    return {drive: undefined, path: '/'};
}
