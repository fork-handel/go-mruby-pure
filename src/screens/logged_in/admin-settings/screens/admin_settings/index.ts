import {withDatabase, withObservables} from '@nozbe/watermelondb/react';

import {observeMyAbilityRules} from '@plaatfm/core/queries/servers/role';

import AdminSettingsIndex from '@/screens/logged_in/admin-settings/screens/admin_settings/admin_settings';

import type {Database} from '@nozbe/watermelondb';

type WithDatabaseArgs = {database: Database};

const enhanced = withObservables([], ({database}: WithDatabaseArgs) => ({
    ability: observeMyAbilityRules(database),
}));

export default withDatabase(enhanced(AdminSettingsIndex));
