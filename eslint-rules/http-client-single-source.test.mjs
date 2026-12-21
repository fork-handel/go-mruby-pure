import { createRuleTester } from "./_test_setup.mjs";
import rule from "./http-client-single-source.mjs";

const ruleTester = createRuleTester();

ruleTester.run("http-client-single-source", rule, {
  valid: [
    {
      filename: "src/api/tracking.ts",
      code: `const response = await this.apiClient.get(url, requestOptions);`,
    },
    {
      filename: "src/commands/remote/sciencemesh.ts",
      code: `import NetworkManager from '@/managers/network_manager';\nconst client = NetworkManager.getClient(serverUrl);`,
    },
    {
      filename: "src/components/logged_in/ocm/ConnectionsPanel.tsx",
      code: `import type {Client} from '@/api/rest';\nexport const x = (client: Client) => client;`,
    },
    {
      filename: "src/components/logged_in/ocm/ConnectionsPanel.test.tsx",
      code: `import NetworkManager from '@/managers/network_manager';`,
    },
    {
      filename: "src/components/logged_in/ocm/ConnectionsPanel.tsx",
      code: `import {listConnections} from '@/commands/remote/sciencemesh';`,
    },
    {
      filename: "src/api/base.ts",
      code: `import type {APIClientInterface} from '@/client/network_client';`,
    },
    {
      // The wrapper itself is the one place allowed to name the package.
      filename: "src/client/network_client/index.ts",
      code: `import {getOrCreateAPIClient} from '@mattermost/react-native-network-client';`,
    },
  ],

  invalid: [
    {
      filename: "src/api/tracking.ts",
      code: `const response = await fetch(url, {method: 'GET'});`,
      errors: [{ messageId: "transportFetch" }],
    },
    {
      filename: "src/components/logged_in/ocm/ConnectionsPanel.tsx",
      code: `import NetworkManager from '@/managers/network_manager';\nconst client = NetworkManager.getClient(serverUrl);`,
      errors: [
        { messageId: "uiUsesClient", data: { source: "@/managers/network_manager" } },
        { messageId: "uiConstructsClient" },
      ],
    },
    {
      filename: "src/hooks/use_server_client.ts",
      code: `const manager = await import('@/managers/network_manager');`,
      errors: [{ messageId: "uiUsesClient", data: { source: "@/managers/network_manager" } }],
    },
    {
      filename: "src/api/base.ts",
      code: `import type {ClientResponse} from '@mattermost/react-native-network-client';`,
      errors: [{ messageId: "directPackageImport" }],
    },
    {
      filename: "src/managers/network_manager.test.ts",
      code: `jest.mock('@mattermost/react-native-network-client', () => ({}));`,
      errors: [{ messageId: "directPackageImport" }],
    },
    {
      // ESLint passes absolute filenames; the rule must still recognise a UI file.
      filename: `${process.cwd()}/src/components/logged_in/ocm/ConnectionsPanel.tsx`,
      code: `import NetworkManager from '@/managers/network_manager';`,
      errors: [{ messageId: "uiUsesClient", data: { source: "@/managers/network_manager" } }],
    },
  ],
});
