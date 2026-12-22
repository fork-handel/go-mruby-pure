import {withDatabase, withObservables} from '@nozbe/watermelondb/react';

import {observeTagNames} from '@plaatfm/core/queries/servers/tag';

import TagsSelect from '@/screens/logged_in/files/sidebar/TagsSelect/tags_select';

import type {Database} from '@nozbe/watermelondb';

type WithDatabaseArgs = {database: Database};

const enhanced = withObservables([], ({database}: WithDatabaseArgs) => ({
    allTags: observeTagNames(database),
}));

export default withDatabase(enhanced(TagsSelect));
