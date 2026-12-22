import { createRuleTester } from "./_test_setup.mjs";
import rule from "./queries-are-read-only.mjs";

const ruleTester = createRuleTester();

ruleTester.run("queries-are-read-only", rule, {
  valid: [
    {
      filename: "packages/core/queries/app/servers.ts",
      code: `import DatabaseManager from '@database/manager';`,
    },
    {
      filename: "packages/core/queries/servers/system.ts",
      code: `import {getCurrentUserId} from '@plaatfm/core/queries/servers/system';`,
    },
    {
      filename: "packages/core/commands/remote/drive.ts",
      code: `import {fetchResourcesByPath} from '@plaatfm/core/commands/remote/resource';`,
    },
    {
      filename: "packages/core/queries/app/servers.ts",
      code: `import type ServerDataOperator from '@database/operator/server_data_operator';`,
    },
    {
      filename: "packages/core/queries/app/servers.test.ts",
      code: `import {switchToServer} from '@plaatfm/core/commands/app/server';`,
    },
  ],

  invalid: [
    {
      filename: "packages/core/queries/servers/drive.ts",
      code: `import {fetchDrives} from '@plaatfm/core/commands/remote/drive';`,
      errors: [{ messageId: "readOnly", data: { source: "@plaatfm/core/commands/remote/drive" } }],
    },
    {
      filename: "packages/core/queries/app/servers.ts",
      code: `import ServerDataOperator from '@database/operator/server_data_operator';`,
      errors: [{ messageId: "readOnly", data: { source: "@database/operator/server_data_operator" } }],
    },
  ],
});
