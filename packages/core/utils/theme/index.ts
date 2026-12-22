import EphemeralStore from '@plaatfm/core/store/ephemeral_store';

/**
 * Keeps the non-React theme cache (EphemeralStore) in step with the theme
 * provider. Editors and other plain modules read the cache; React reads the
 * context. Port of mattermost-mobile's `updateThemeIfNeeded`.
 */
export const updateThemeIfNeeded = (theme: Theme, force = false) => {
    const storedTheme = EphemeralStore.getTheme();
    if (theme !== storedTheme || force) {
        EphemeralStore.setTheme(theme);
    }
};
