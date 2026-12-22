import { REPO_ROOT } from "./_root.mjs";
// One HTTP transport, and one doorway into it.
//
// specs/12-http-client.md. Checks:
//
//  - the transport (`packages/core/client/tracking.ts`) talks through the `APIClientInterface`
//    (`this.apiClient.get/post/...`), never the global `fetch`. The client owns
//    the session: headers, cookies, retries, TLS and metrics.
//  - UI files get their client from an action or query, never from
//    `NetworkManager` directly. Same layering as `ui-uses-actions`, which
//    guards the database layer.
//  - application and test code imports the network-client surface (values and
//    types) from plaat.fm's own wrapper (`@plaatfm/core/client/network_client`, the
//    per-platform implementation in `packages/core/client/network_client/`), never from
//    `@mattermost/react-native-network-client` directly. The wrapper is the
//    only file allowed to name the package.

const UI_FILE = /^src\/(?:app|components|hooks)\/|^src\/extensions\/[^/]+\/(?:components|routes)\//;
const TRANSPORT = "packages/core/client/tracking.ts";
const WRAPPER_DIR = "packages/core/client/network_client/";
const PACKAGE = "@mattermost/react-native-network-client";
const CLIENT_MANAGER = /^@\/?managers\/network_manager$/;

// ESLint hands rules an absolute filename; the path predicates below are
// written relative to the project root.
const filenameOf = (context) => {
  const raw = String(context.filename ?? context.getFilename()).replaceAll("\\", "/");
  const cwd = String(REPO_ROOT).replaceAll("\\", "/").replace(/\/+$/, "");
  return raw.startsWith(`${cwd}/`) ? raw.slice(cwd.length + 1) : raw;
};
const isTestFile = (filename) => /\.(test|spec)\.[cm]?[jt]sx?$/.test(filename);

export default {
  meta: {
    type: "problem",
    docs: { description: "HTTP goes through the network client, and UI goes through actions" },
    schema: [],
    messages: {
      transportFetch:
        "`packages/core/client/tracking.ts` must call `this.apiClient` instead of global `fetch`.",
      uiUsesClient:
        "UI uses actions and queries, not `{{source}}` directly. Move this into an action (`@plaatfm/core/commands/...`) and call that.",
      uiConstructsClient:
        "UI must not build an HTTP client. Move `NetworkManager.getClient` into an action (`@plaatfm/core/commands/...`).",
      directPackageImport:
        "Import the network-client surface from `@plaatfm/core/client/network_client` (plaat.fm's wrapper), not from `@mattermost/react-native-network-client` directly. Only `packages/core/client/network_client/` may name the package.",
    },
  },

  create(context) {
    const filename = filenameOf(context);
    if (filename.startsWith(WRAPPER_DIR)) return {};

    const isTest = isTestFile(filename);
    const isTransport = filename === TRANSPORT;
    const isUI = !isTest && UI_FILE.test(filename);
    const clientNames = new Set();

    return {
      ImportDeclaration(node) {
        const source = node.source.value;
        if (typeof source !== "string") return;
        if (source === PACKAGE) {
          context.report({ node, messageId: "directPackageImport" });
          return;
        }
        if (!isUI || node.importKind === "type") return;
        if (!CLIENT_MANAGER.test(source)) return;
        for (const specifier of node.specifiers) clientNames.add(specifier.local.name);
        context.report({ node, messageId: "uiUsesClient", data: { source } });
      },

      ImportExpression(node) {
        const source = node.source;
        if (source.type !== "Literal" || typeof source.value !== "string") return;
        if (source.value === PACKAGE) {
          context.report({ node, messageId: "directPackageImport" });
          return;
        }
        if (!isUI) return;
        if (CLIENT_MANAGER.test(source.value)) {
          context.report({ node, messageId: "uiUsesClient", data: { source: source.value } });
        }
      },

      CallExpression(node) {
        // jest.mock('@mattermost/react-native-network-client') in tests must
        // mock the wrapper the code under test actually imports.
        if (
          node.callee?.type === "MemberExpression" &&
          node.callee.object?.name === "jest" &&
          node.callee.property?.name === "mock" &&
          node.arguments[0]?.type === "Literal" &&
          node.arguments[0].value === PACKAGE
        ) {
          context.report({ node, messageId: "directPackageImport" });
          return;
        }
        if (isTransport && node.callee.type === "Identifier" && node.callee.name === "fetch") {
          context.report({ node, messageId: "transportFetch" });
          return;
        }
        if (!isUI) return;
        if (node.callee.type !== "MemberExpression") return;
        if (node.callee.object.type !== "Identifier") return;
        if (!clientNames.has(node.callee.object.name)) return;
        if (node.callee.property.type !== "Identifier" || node.callee.property.name !== "getClient") return;
        context.report({ node, messageId: "uiConstructsClient" });
      },
    };
  },
};
