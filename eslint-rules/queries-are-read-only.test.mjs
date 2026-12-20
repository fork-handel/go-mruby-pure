import { createRuleTester } from "./_test_setup.mjs";
import rule from "./queries-are-read-only.mjs";

const ruleTester = createRuleTester();

ruleTester.run("queries-are-read-only", rule, {
  valid: [
    {
      filename: "src/queries/app/servers.ts",
      code: `import DatabaseManager from '@database/manager';`,
    },
    {
      filename: "src/queries/servers/system.ts",
      code: `import {getCurrentUserId} from '@/queries/servers/system';`,
    },
    {
      filename: "src/actions/remote/drive.ts",
      code: `import {fetchResourcesByPath} from '@/actions/remote/resource';`,
    },
    {
      filename: "src/queries/app/servers.ts",
      code: `import type ServerDataOperator from '@database/operator/server_data_operator';`,
    },
    {
      filename: "src/queries/app/servers.test.ts",
      code: `import {switchToServer} from '@/actions/app/server';`,
    },
  ],

  invalid: [
    {
      filename: "src/queries/servers/drive.ts",
      code: `import {fetchDrives} from '@/actions/remote/drive';`,
      errors: [{ messageId: "readOnly", data: { source: "@/actions/remote/drive" } }],
    },
    {
      filename: "src/queries/app/servers.ts",
      code: `import ServerDataOperator from '@database/operator/server_data_operator';`,
      errors: [{ messageId: "readOnly", data: { source: "@database/operator/server_data_operator" } }],
    },
  ],
});
