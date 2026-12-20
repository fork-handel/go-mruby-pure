import {withDatabase, withObservables} from '@nozbe/watermelondb/react';

import {observeActivities} from '@/queries/servers/activity';

import ActivitiesPanel from '@/extensions/files/components/sidebar/ActivitiesPanel/activities_panel';

import type {Database} from '@nozbe/watermelondb';

type WithDatabaseArgs = {database: Database};

const enhanced = withObservables([], ({database}: WithDatabaseArgs) => ({
    activities: observeActivities(database),
}));

export default withDatabase(enhanced(ActivitiesPanel));
export {interpolate} from '@/extensions/files/components/sidebar/ActivitiesPanel/activities_panel';
