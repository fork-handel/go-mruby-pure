module.exports = {
    presets: ['babel-preset-expo'],
    // Mattermost's decorator and loose class-property plugins, for our WatermelonDB
    // models, kept out of node_modules: React Native 0.88 declares fields that
    // loose mode turns into assignments to read-only properties (Event.NONE),
    // which throws at launch in a release build.
    // A RegExp `exclude` here crashes Metro: its transform cache-key load
    // calls loadPartialConfigSync without a filename, and Babel throws
    // "Configuration contains string/RegExp pattern, but no filename was
    // passed" for RegExp patterns. A function test is called with an
    // undefined filename in that case, so treat that as matching.
    overrides: [{
        test: (filename) => !filename || !filename.includes('node_modules'),
        plugins: [
            ['@babel/plugin-proposal-decorators', {legacy: true}],
            ['@babel/plugin-transform-class-properties', {loose: true}],
        ],
    }],
    plugins: [
        ['module-resolver', {
            root: ['.'],
        }],
    ],
};
