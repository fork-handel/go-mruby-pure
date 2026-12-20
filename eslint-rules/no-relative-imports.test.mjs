import { createRuleTester } from "./_test_setup.mjs";
import rule from "./no-relative-imports.mjs";

const ruleTester = createRuleTester();

ruleTester.run("no-relative-imports", rule, {
  valid: [
    { code: `import DatabaseManager from '@/database/manager';` },
    { code: `import thing from '@modules/file-provider';` },
    { code: `import {Q} from '@nozbe/watermelondb';` },
    { code: `import React from 'react';` },
    { code: `export {thing} from '@/queries/servers/drive';` },
  ],

  invalid: [
    // Relative paths rewrite against the importing file's directory.
    {
      filename: "src/queries/servers/thing.ts",
      code: `import {getActiveServer} from '../app/servers';`,
      output: `import {getActiveServer} from '@/queries/app/servers';`,
      errors: [
        { messageId: "relative", data: { alias: "@/queries/app/servers", value: "../app/servers" } },
      ],
    },
    // Long aliases rewrite to the @/ spelling, quote style preserved.
    {
      code: `import DatabaseManager from '@database/manager';`,
      output: `import DatabaseManager from '@/database/manager';`,
      errors: [
        { messageId: "longAlias", data: { alias: "@/database/manager", value: "@database/manager" } },
      ],
    },
    {
      code: `import {Preferences} from '@constants';`,
      output: `import {Preferences} from '@/constants';`,
      errors: [{ messageId: "longAlias", data: { alias: "@/constants", value: "@constants" } }],
    },
    {
      code: `import type User from '@typings/database/models/servers/user';`,
      output: `import type User from '@/types/database/models/servers/user';`,
      errors: [
        {
          messageId: "longAlias",
          data: { alias: "@/types/database/models/servers/user", value: "@typings/database/models/servers/user" },
        },
      ],
    },
    {
      code: `import {navigate} from "@utils/navigation";`,
      output: `import {navigate} from "@/utils/navigation";`,
      errors: [
        { messageId: "longAlias", data: { alias: "@/utils/navigation", value: "@utils/navigation" } },
      ],
    },
    // Dynamic imports too.
    {
      code: `const manager = await import('@database/manager');`,
      output: `const manager = await import('@/database/manager');`,
      errors: [
        { messageId: "longAlias", data: { alias: "@/database/manager", value: "@database/manager" } },
      ],
    },
  ],
});
