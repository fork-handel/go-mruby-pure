import { createRuleTester } from "./_test_setup.mjs";
import rule from "./shell-session-single-writer.mjs";

const ruleTester = createRuleTester();

ruleTester.run("shell-session-single-writer", rule, {
  valid: [
    {
      filename: "packages/core/managers/shell_bridge.ts",
      code: `const publish = (globalThis as {__plaatSession?: (s: unknown) => void}).__plaatSession;`,
    },
    {
      filename: "packages/core/managers/shell_bridge.test.ts",
      code: `(globalThis as {__plaatSession?: unknown}).__plaatSession = publish;`,
    },
    {
      filename: "src/screens/server_switcher/index.tsx",
      code: `import {publishSession} from '@managers/shell_bridge';
void publishSession(serverUrl);`,
    },
  ],

  invalid: [
    {
      filename: "src/screens/server_switcher/index.tsx",
      code: `(globalThis as any).__plaatSession = publish;`,
      errors: [{ messageId: "singleWriter" }],
    },
    {
      filename: "src/hooks/saved_accounts.ts",
      code: `type Shell = {'__plaatSession'?: (s: unknown) => void};`,
      errors: [{ messageId: "singleWriter" }],
    },
  ],
});
