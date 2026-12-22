import { createRuleTester } from "./_test_setup.mjs";
import rule from "./http-client-single-source.mjs";

const ruleTester = createRuleTester();

ruleTester.run("http-client-single-source", rule, {
  valid: [
    {
      filename: "packages/core/client/tracking.ts",
      code: `const response = await this.apiClient.get(url, requestOptions);`,
    },
    {
      filename: "packages/core/commands/remote/sciencemesh.ts",
      code: `import NetworkManager from '@plaatfm/core/managers/network_manager';\nconst client = NetworkManager.getClient(serverUrl);`,
    },
    {
      filename: "src/screens/ocm_connections/index.tsx",
      code: `import type {Client} from '@plaatfm/core/client/rest';\nexport const x = (client: Client) => client;`,
    },
    {
      filename: "src/screens/ocm_connections/index.test.tsx",
      code: `import NetworkManager from '@plaatfm/core/managers/network_manager';`,
    },
    {
      filename: "src/screens/ocm_connections/index.tsx",
      code: `import {listConnections} from '@plaatfm/core/commands/remote/sciencemesh';`,
    },
    {
      filename: "packages/core/client/base.ts",
      code: `import type {APIClientInterface} from '@plaatfm/core/client/network_client';`,
    },
    {
      // The wrapper itself is the one place allowed to name the package.
      filename: "packages/core/client/network_client/index.ts",
      code: `import {getOrCreateAPIClient} from '@mattermost/react-native-network-client';`,
    },
  ],

  invalid: [
    {
      filename: "packages/core/client/tracking.ts",
      code: `const response = await fetch(url, {method: 'GET'});`,
      errors: [{ messageId: "transportFetch" }],
    },
    {
      filename: "src/screens/ocm_connections/index.tsx",
      code: `import NetworkManager from '@plaatfm/core/managers/network_manager';\nconst client = NetworkManager.getClient(serverUrl);`,
      errors: [
        { messageId: "uiUsesClient", data: { source: "@plaatfm/core/managers/network_manager" } },
        { messageId: "uiConstructsClient" },
      ],
    },
    {
      filename: "src/hooks/use_server_client.ts",
      code: `const manager = await import('@plaatfm/core/managers/network_manager');`,
      errors: [{ messageId: "uiUsesClient", data: { source: "@plaatfm/core/managers/network_manager" } }],
    },
    {
      filename: "packages/core/client/base.ts",
      code: `import type {ClientResponse} from '@mattermost/react-native-network-client';`,
      errors: [{ messageId: "directPackageImport" }],
    },
    {
      filename: "packages/core/managers/network_manager.test.ts",
      code: `jest.mock('@mattermost/react-native-network-client', () => ({}));`,
      errors: [{ messageId: "directPackageImport" }],
    },
    {
      // ESLint passes absolute filenames; the rule must still recognise a UI file.
      filename: `${process.cwd()}/src/screens/ocm_connections/index.tsx`,
      code: `import NetworkManager from '@plaatfm/core/managers/network_manager';`,
      errors: [{ messageId: "uiUsesClient", data: { source: "@plaatfm/core/managers/network_manager" } }],
    },
  ],
});
