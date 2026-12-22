import { createRuleTester } from "./_test_setup.mjs";
import rule from "./no-logging-in-queries-rest.mjs";

const ruleTester = createRuleTester();

ruleTester.run("no-logging-in-queries-rest", rule, {
  valid: [
    {
      filename: "packages/core/queries/servers/drive.ts",
      code: `import DatabaseManager from '@plaatfm/core/database/manager';`,
    },
    // isErrorWithStatusCode inspects errors without logging/unwrapping — allowed.
    {
      filename: "packages/core/client/rest/index.ts",
      code: `import {isErrorWithStatusCode} from '@plaatfm/core/utils/errors';`,
    },
    // The action boundary is exactly where logging belongs.
    {
      filename: "packages/core/commands/remote/drive.ts",
      code: `
        import {logDebug} from '@plaatfm/core/utils/log';
        import {getFullErrorMessage} from '@plaatfm/core/utils/errors';
      `,
    },
    // Test files may import whatever they stub.
    {
      filename: "packages/core/queries/servers/drive.test.ts",
      code: `import {logDebug} from '@plaatfm/core/utils/log';`,
    },
  ],

  invalid: [
    {
      filename: "packages/core/queries/servers/drive.ts",
      code: `import {logDebug} from '@plaatfm/core/utils/log';`,
      errors: [{ messageId: "banned", data: { name: "logDebug" } }],
    },
    {
      filename: "packages/core/client/rest/drives.ts",
      code: `import {getFullErrorMessage} from '@plaatfm/core/utils/errors';`,
      errors: [{ messageId: "banned", data: { name: "getFullErrorMessage" } }],
    },
    {
      filename: "packages/core/queries/servers/group.ts",
      code: `import {logInfo, logWarning} from '@plaatfm/core/utils/log';`,
      errors: [
        { messageId: "banned", data: { name: "logInfo" } },
        { messageId: "banned", data: { name: "logWarning" } },
      ],
    },
  ],
});
