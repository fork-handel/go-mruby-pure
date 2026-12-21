import { createRuleTester } from "./_test_setup.mjs";
import rule from "./ui-uses-actions.mjs";

const ruleTester = createRuleTester();

ruleTester.run("ui-uses-actions", rule, {
  valid: [
    {
      filename: "src/components/logged-out/ChooserView.tsx",
      code: `import {logout} from '@/commands/remote/session';`,
    },
    {
      filename: "src/app/(logged_in)/_layout.tsx",
      code: `import {withServerDatabase} from '@database/components';`,
    },
    {
      filename: "src/hooks/saved_accounts.ts",
      code: `import {observeAllServers} from '@queries/app/servers';`,
    },
    {
      filename: "src/components/accounts/ServerSwitcher.tsx",
      code: `import type {ServersModel} from '@database/models/app';`,
    },
    {
      filename: "src/commands/app/server.ts",
      code: `import DatabaseManager from '@database/manager';`,
    },
    {
      filename: "src/components/accounts/ServerSwitcher.test.tsx",
      code: `import DatabaseManager from '@database/manager';`,
    },
  ],

  invalid: [
    {
      filename: "src/components/accounts/ServerSwitcher.tsx",
      code: `import DatabaseManager from '@database/manager';`,
      errors: [{ messageId: "uiUsesActions", data: { source: "@database/manager" } }],
    },
    {
      filename: "src/app/(logged_out)/server.tsx",
      code: `import {handleServerResponse} from '@database/operator/server_data_operator';`,
      errors: [{ messageId: "uiUsesActions", data: { source: "@database/operator/server_data_operator" } }],
    },
    {
      filename: "src/hooks/saved_accounts.ts",
      code: `import DatabaseManager from '@/database/manager';`,
      errors: [{ messageId: "uiUsesActions", data: { source: "@/database/manager" } }],
    },
    {
      filename: "src/extensions/files/routes/files/link/[...driveAliasAndItem].tsx",
      code: `const manager = await import('@database/manager');`,
      errors: [{ messageId: "uiUsesActions", data: { source: "@database/manager" } }],
    },
    {
      // ESLint passes absolute filenames; the rule must still recognise a UI file.
      filename: `${process.cwd()}/src/components/accounts/ServerSwitcher.tsx`,
      code: `import DatabaseManager from '@database/manager';`,
      errors: [{ messageId: "uiUsesActions", data: { source: "@database/manager" } }],
    },
  ],
});
