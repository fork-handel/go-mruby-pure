import actionsCatchLogsErrors from './actions-catch-logs-errors.mjs';
import databaseTestsLifecycle from './database-tests-lifecycle.mjs';
import localCommandsTestsCanonicalShape from './local-commands-tests-canonical-shape.mjs';
import noFetchonlyOutsideRemoteActions from './no-fetchonly-outside-remote-actions.mjs';
import noLoggingInQueriesRest from './no-logging-in-queries-rest.mjs';
import noWatermelondbOutsideQueries from './no-watermelondb-outside-queries.mjs';
import observeSingleUnwraps from './observe-single-unwraps.mjs';
import queriesAreReadOnly from './queries-are-read-only.mjs';
import queriesHaveStructuredTests from './queries-have-structured-tests.mjs';
import remoteCommandsTestsCanonicalShape from './remote-commands-tests-canonical-shape.mjs';
import uiUsesActions from './ui-uses-actions.mjs';
import vikunjaHttpSingleSource from './vikunja-http-single-source.mjs';

export default {
    meta: {name: 'eslint-plugin-appstore2'},
    rules: {
        'actions-catch-logs-errors': actionsCatchLogsErrors,
        'database-tests-lifecycle': databaseTestsLifecycle,
        'local-commands-tests-canonical-shape': localCommandsTestsCanonicalShape,
        'no-fetchonly-outside-remote-actions': noFetchonlyOutsideRemoteActions,
        'no-logging-in-queries-rest': noLoggingInQueriesRest,
        'no-watermelondb-outside-queries': noWatermelondbOutsideQueries,
        'observe-single-unwraps': observeSingleUnwraps,
        'queries-are-read-only': queriesAreReadOnly,
        'queries-have-structured-tests': queriesHaveStructuredTests,
        'remote-commands-tests-canonical-shape': remoteCommandsTestsCanonicalShape,
        'ui-uses-actions': uiUsesActions,
        'vikunja-http-single-source': vikunjaHttpSingleSource,
    },
};
