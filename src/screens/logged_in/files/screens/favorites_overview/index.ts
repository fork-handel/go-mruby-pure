import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import {distinctUntilChanged, map} from 'rxjs/operators';

import {observeFavoriteResources} from '@plaatfm/core/queries/servers/resource';
import {resourceModelToResource} from '@plaatfm/core/utils/resources';

import FavoritesOverview from '@/screens/logged_in/files/screens/favorites_overview/favorites_overview';

import type {Database} from '@nozbe/watermelondb';
import type {Resource} from '@plaatfm/core/client/rest/webdav';

type WithDatabaseArgs = {database: Database};

// A resource row write re-emits the whole favorite collection even when the
// rendered values did not change (last_fetched_at, sync bookkeeping). The
// resource's etag is the server's change marker, so compare on it instead of
// handing the screen a fresh array identity on every write.
const sameResources = (a: Resource[], b: Resource[]) => {
    return (
        a.length === b.length &&
        a.every((resource, index) => {
            const other = b[index];
            return (
                resource.id === other.id &&
                resource.etag === other.etag &&
                resource.favorite === other.favorite &&
                resource.name === other.name
            );
        })
    );
};

// refs/mattermost-mobile screen connector pattern: observe DB only, never fetch.
const enhanced = withObservables([], ({database}: WithDatabaseArgs) => ({
    resources: observeFavoriteResources(database).pipe(
        map((models) => models.map(resourceModelToResource)),
        distinctUntilChanged(sameResources),
    ),
}));

export default withDatabase(enhanced(FavoritesOverview));
