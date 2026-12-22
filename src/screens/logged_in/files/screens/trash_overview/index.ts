import {withDatabase, withObservables} from '@nozbe/watermelondb/react';

import TrashOverview from '@/screens/logged_in/files/screens/trash_overview/trash_overview';
import {observeSpaces} from '@plaatfm/core/queries/servers/drive';

import type {Database} from '@nozbe/watermelondb';

type WithDatabaseArgs = {database: Database};

// refs/mattermost-mobile/app/screens/pinned_messages/index.ts: the connector
// only observes the database. It never fetches.
const enhanced = withObservables([], ({database}: WithDatabaseArgs) => ({
    drives: observeSpaces(database),
}));

export default withDatabase(enhanced(TrashOverview));
