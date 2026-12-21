import { createRuleTester } from "./_test_setup.mjs";
import rule from "./no-logging-in-queries-rest.mjs";

const ruleTester = createRuleTester();

ruleTester.run("no-logging-in-queries-rest", rule, {
  valid: [
    {
      filename: "src/queries/servers/drive.ts",
      code: `import DatabaseManager from '@/database/manager';`,
    },
    // isErrorWithStatusCode inspects errors without logging/unwrapping — allowed.
    {
      filename: "src/api/rest/index.ts",
      code: `import {isErrorWithStatusCode} from '@/utils/errors';`,
    },
    // The action boundary is exactly where logging belongs.
    {
      filename: "src/commands/remote/drive.ts",
      code: `
        import {logDebug} from '@/utils/log';
        import {getFullErrorMessage} from '@/utils/errors';
      `,
    },
    // Test files may import whatever they stub.
    {
      filename: "src/queries/servers/drive.test.ts",
      code: `import {logDebug} from '@/utils/log';`,
    },
  ],

  invalid: [
    {
      filename: "src/queries/servers/drive.ts",
      code: `import {logDebug} from '@/utils/log';`,
      errors: [{ messageId: "banned", data: { name: "logDebug" } }],
    },
    {
      filename: "src/api/rest/drives.ts",
      code: `import {getFullErrorMessage} from '@/utils/errors';`,
      errors: [{ messageId: "banned", data: { name: "getFullErrorMessage" } }],
    },
    {
      filename: "src/queries/servers/group.ts",
      code: `import {logInfo, logWarning} from '@/utils/log';`,
      errors: [
        { messageId: "banned", data: { name: "logInfo" } },
        { messageId: "banned", data: { name: "logWarning" } },
      ],
    },
  ],
});
