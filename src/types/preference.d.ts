/**
 * A row of the server database's Preference table. Same shape as
 * mattermost-mobile's `PreferenceType` (refs/mattermost-mobile/app/typings/database/database.d.ts).
 */
type PreferenceType = {
    category: string;
    name: string;
    user_id: string;
    value: string;
};
