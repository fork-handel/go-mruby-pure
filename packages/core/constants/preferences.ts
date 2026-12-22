/**
 * Port of refs/mattermost-mobile/app/constants/preferences.ts.
 *
 * Only the categories this app actually stores are kept. The theme
 * preference lives in the server database's Preference table (see
 * src/context/theme and src/queries/servers/preference.ts), so its category
 * name is the single source of truth for both the writer and the query.
 *
 * THEMES holds the built-in themes.
 */
export const CATEGORIES_TO_KEEP = {
    THEME: 'theme',
};

export const CATEGORIES = {
    ...CATEGORIES_TO_KEEP,
};

const THEMES = {
    denim: {
        type: 'Denim',
        sidebarBg: '#1e325c',
        sidebarText: '#ffffff',
        sidebarUnreadText: '#ffffff',
        sidebarTextHoverBg: '#28427b',
        sidebarTextActiveBorder: '#5d89ea',
        sidebarTextActiveColor: '#ffffff',
        sidebarHeaderBg: '#192a4d',
        sidebarHeaderTextColor: '#ffffff',
        sidebarTeamBarBg: '#162545',
        onlineIndicator: '#3db887',
        awayIndicator: '#ffbc1f',
        dndIndicator: '#d24b4e',
        mentionBg: '#ffffff',
        mentionColor: '#1e325c',
        centerChannelBg: '#ffffff',
        centerChannelColor: '#3f4350',
        newMessageSeparator: '#cc8f00',
        linkColor: '#386fe5',
        buttonBg: '#1c58d9',
        buttonColor: '#ffffff',
        errorTextColor: '#d24b4e',
        mentionHighlightBg: '#ffd470',
        mentionHighlightLink: '#1b1d22',
        codeTheme: 'github',
    },
    onyx: {
        type: 'Onyx',
        sidebarBg: '#202228',
        sidebarText: '#ffffff',
        sidebarUnreadText: '#ffffff',
        sidebarTextHoverBg: '#25262a',
        sidebarTextActiveBorder: '#4a7ce8',
        sidebarTextActiveColor: '#ffffff',
        sidebarHeaderBg: '#24272d',
        sidebarHeaderTextColor: '#ffffff',
        sidebarTeamBarBg: '#292c33',
        onlineIndicator: '#3db887',
        awayIndicator: '#f5ab00',
        dndIndicator: '#d24b4e',
        mentionBg: '#4b7ce7',
        mentionColor: '#ffffff',
        centerChannelBg: '#191b1f',
        centerChannelColor: '#e3e4e8',
        newMessageSeparator: '#1adbdb',
        linkColor: '#5d89ea',
        buttonBg: '#4a7ce8',
        buttonColor: '#ffffff',
        errorTextColor: '#da6c6e',
        mentionHighlightBg: '#0d6e6e',
        mentionHighlightLink: '#a4f4f4',
        codeTheme: 'monokai',
    },
} satisfies Record<string, Theme>;

const Preferences = {
    CATEGORIES,
    THEMES,
};

export default Preferences;
