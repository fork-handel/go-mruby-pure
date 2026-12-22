import actionsCatchLogsErrors from "./actions-catch-logs-errors.mjs";
import actionsTestsCanonicalShape from "./actions-tests-canonical-shape.mjs";
import componentTestsCanonicalShape from "./component-tests-canonical-shape.mjs";
import dialogsSingleSource from "./dialogs-single-source.mjs";
import databaseTestsLifecycle from "./database-tests-lifecycle.mjs";
import localActionsTestsCanonicalShape from "./local-actions-tests-canonical-shape.mjs";
import adwVariants from "./adw-variants.mjs";
import alignedObjectValues from "./aligned-object-values.mjs";
import alignedExtensionPoints from "./aligned-extension-points.mjs";
import destructureExtensionPoint from "./destructure-extension-point.mjs";
import extensionManifestComment from "./extension-manifest-comment.mjs";
import extensionGraph from "./extension-graph.mjs";
import extensionPointConstants from "./extension-point-constants.mjs";
import hookSubscriptionsNarrow from "./hook-subscriptions-narrow.mjs";
import httpClientSingleSource from "./http-client-single-source.mjs";
import inlineExtensions from "./inline-extensions.mjs";
import keychainSingleSource from "./keychain-single-source.mjs";
import launchOwnsDeeplinks from "./launch-owns-deeplinks.mjs";
import typesAtTop from "./types-at-top.mjs";
import privateExtensionPoints from "./private-extension-points.mjs";
import manifestKeyOrder from "./manifest-key-order.mjs";
import multilineExtensions from "./multiline-extensions.mjs";
import multilineImports from "./multiline-imports.mjs";
import navigationSingleMover from "./navigation-single-mover.mjs";
import navigationStoreSingleWriter from "./navigation-store-single-writer.mjs";
import noDomElements from "./no-dom-elements.mjs";
import noInlineClasses from "./no-inline-classes.mjs";
import noLoggingInQueriesRest from "./no-logging-in-queries-rest.mjs";
import observeSingleUnwraps from "./observe-single-unwraps.mjs";
import noWatermelondbOutsideQueries from "./no-watermelondb-outside-queries.mjs";
import noFetchonlyOutsideRemoteActions from "./no-fetchonly-outside-remote-actions.mjs";
import uiStateNotFromFetch from "./ui-state-not-from-fetch.mjs";
import noRelativeImports from "./no-relative-imports.mjs";
import queriesAreReadOnly from "./queries-are-read-only.mjs";
import queriesHaveStructuredTests from "./queries-have-structured-tests.mjs";
import redirectPreservesParams from "./redirect-preserves-params.mjs";
import restTestsCanonicalShape from "./rest-tests-canonical-shape.mjs";
import screenIdArgument from "./screen-id-argument.mjs";
import selectionStoreOwnership from "./selection-store-ownership.mjs";
import shellSessionSingleWriter from "./shell-session-single-writer.mjs";
import stableStoreEffectDeps from "./stable-store-effect-deps.mjs";
import testHelperUsage from "./test-helper-usage.mjs";
import tokenRefreshSingleSource from "./token-refresh-single-source.mjs";
import uiUsesActions from "./ui-uses-actions.mjs";

export default {
  meta: { name: "eslint-plugin-kremlin" },
  rules: {
    "actions-catch-logs-errors": actionsCatchLogsErrors,
    "actions-tests-canonical-shape": actionsTestsCanonicalShape,
    "component-tests-canonical-shape": componentTestsCanonicalShape,
    "dialogs-single-source": dialogsSingleSource,
    "database-tests-lifecycle": databaseTestsLifecycle,
    "local-actions-tests-canonical-shape": localActionsTestsCanonicalShape,
    "adw-variants": adwVariants,
    "aligned-extension-points": alignedExtensionPoints,
    "aligned-object-values": alignedObjectValues,
    "destructure-extension-point": destructureExtensionPoint,
    "extension-graph": extensionGraph,
    "extension-manifest-comment": extensionManifestComment,
    "extension-point-constants": extensionPointConstants,
    "hook-subscriptions-narrow": hookSubscriptionsNarrow,
    "http-client-single-source": httpClientSingleSource,
    "inline-extensions": inlineExtensions,
    "keychain-single-source": keychainSingleSource,
    "launch-owns-deeplinks": launchOwnsDeeplinks,
    "manifest-key-order": manifestKeyOrder,
    "multiline-extensions": multilineExtensions,
    "multiline-imports": multilineImports,
    "navigation-single-mover": navigationSingleMover,
    "navigation-store-single-writer": navigationStoreSingleWriter,
    "no-dom-elements": noDomElements,
    "no-inline-classes": noInlineClasses,
    "private-extension-points": privateExtensionPoints,
    "queries-are-read-only": queriesAreReadOnly,
    "queries-have-structured-tests": queriesHaveStructuredTests,
    "redirect-preserves-params": redirectPreservesParams,
    "rest-tests-canonical-shape": restTestsCanonicalShape,
    "screen-id-argument": screenIdArgument,
    "selection-store-ownership": selectionStoreOwnership,
    "shell-session-single-writer": shellSessionSingleWriter,
    "stable-store-effect-deps": stableStoreEffectDeps,
    "test-helper-usage": testHelperUsage,
    "token-refresh-single-source": tokenRefreshSingleSource,
    "types-at-top": typesAtTop,
    "no-logging-in-queries-rest": noLoggingInQueriesRest,
    "no-relative-imports": noRelativeImports,
    "observe-single-unwraps": observeSingleUnwraps,
    "no-watermelondb-outside-queries": noWatermelondbOutsideQueries,
    "no-fetchonly-outside-remote-actions": noFetchonlyOutsideRemoteActions,
    "ui-state-not-from-fetch": uiStateNotFromFetch,
    "ui-uses-actions": uiUsesActions,
  },
};
