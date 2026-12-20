import {withDatabase, withObservables} from '@nozbe/watermelondb/react';

import {observeTagNames} from '@/queries/servers/tag';

import TagsSelect from '@/extensions/files/components/sidebar/TagsSelect/tags_select';

import type {Database} from '@nozbe/watermelondb';

type WithDatabaseArgs = {database: Database};

const enhanced = withObservables([], ({database}: WithDatabaseArgs) => ({
    allTags: observeTagNames(database),
}));

export default withDatabase(enhanced(TagsSelect));
