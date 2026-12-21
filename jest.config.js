process.env.TZ = 'UTC';

module.exports = {
    preset: 'jest-expo',
    verbose: true,
    moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json', 'node'],
    clearMocks: true,
    forceExit: true,
    testTimeout: 30000,
    // Whitelist discovery: unit tests are colocated in src/ (test/unit/ holds
    // only setup/mocks/fixtures). Without this, Jest's default testMatch
    // sweeps in unrelated suites like .github/actions/**/*.test.js, which
    // have their own runners in CI.
    roots: ['<rootDir>/src', '<rootDir>/test/unit', '<rootDir>/packages'],
    setupFilesAfterEnv: ['<rootDir>/test/unit/setup.ts'],
    collectCoverageFrom: ['src/**/*.{js,jsx,ts,tsx}'],
    coverageReporters: ['lcov', 'text-summary', 'json-summary'],
    testPathIgnorePatterns: ['/node_modules/', '/refs/', '/server/', '/hack/', '/.devenv/', '/test/e2e/', '/.github/'],
    modulePathIgnorePatterns: ['<rootDir>/refs/', '<rootDir>/server/', '<rootDir>/hack/', '<rootDir>/.devenv/'],
    moduleNameMapper: {
        '^@test/(.*)$': '<rootDir>/test/$1',
        '^@/(.*)$': '<rootDir>/src/$1',
        '^@modules/(.*)$': '<rootDir>/modules/$1',
        '^@plaatfm/(.*)$': '<rootDir>/packages/$1',
    },
    transformIgnorePatterns: [
        'node_modules/(?!(?:\\.pnpm/.*node_modules/)?' +
        '(@react-native|react-native|' +
        'expo(?:-[^/]+)?|@expo|expo-modules-core|' +
        'standard-navigation|' +
        '@nozbe/watermelondb|' +
        'uniwind|' +
        'uuid))',
    ],
};
