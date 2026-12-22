import { createRuleTester } from "./_test_setup.mjs";
import rule from "./no-watermelondb-outside-queries.mjs";

const ruleTester = createRuleTester();

ruleTester.run("no-watermelondb-outside-queries", rule, {
  valid: [
    // The doorway itself: queries may import the builder.
    {
      filename: "packages/core/queries/servers/group.ts",
      code: `import {Database, Q} from '@nozbe/watermelondb';`,
    },
    // Database layer: manager/operator/models touch WatermelonDB directly.
    {
      filename: "packages/core/database/models/server/group.ts",
      code: `import {Model} from '@nozbe/watermelondb';`,
    },
    {
      filename: "packages/core/database/manager/index.ts",
      code: `import {Q} from '@nozbe/watermelondb';`,
    },
    // Actions build queries around the doorway (allowed zone).
    {
      filename: "packages/core/commands/remote/resource.ts",
      code: `import {Q} from '@nozbe/watermelondb';`,
    },
    // Type-only imports are erased: legal in UI.
    {
      filename: "src/app/(logged_in)/actions.tsx",
      code: `import type {Database} from '@nozbe/watermelondb';`,
    },
    // Inline type specifiers are erased too.
    {
      filename: "src/components/Thing.tsx",
      code: `import {type Database, type Model} from '@nozbe/watermelondb';`,
    },
    // The composition root: withObservables/withDatabase from the /react
    // subpath binds components to query-layer observables; not the builder.
    {
      filename: "src/extensions/files/routes/files/index.tsx",
      code: `import {withDatabase, withObservables} from '@nozbe/watermelondb/react';`,
    },
    // Type subpaths carry no query builder.
    {
      filename: "packages/core/types/database/models/server/group.ts",
      code: `import type {Associations} from '@nozbe/watermelondb/Model';`,
    },
    // Test files are fixtures.
    {
      filename: "src/components/Thing.test.tsx",
      code: `import {Q} from '@nozbe/watermelondb';`,
    },
  ],

  invalid: [
    // The side door: Q in a component.
    {
      filename: "src/components/GroupList.tsx",
      code: `import {Q} from '@nozbe/watermelondb';`,
      errors: [{ messageId: "outsideQueries", data: { name: "Q" } }],
    },
    // Route building its own query.
    {
      filename: "src/app/(logged_in)/(home)/groups.tsx",
      code: `import {Q} from '@nozbe/watermelondb';`,
      errors: [{ messageId: "outsideQueries", data: { name: "Q" } }],
    },
    // Database as a value (not type-only) in a hook.
    {
      filename: "src/hooks/useGroups.ts",
      code: `import {Database} from '@nozbe/watermelondb';`,
      errors: [{ messageId: "outsideQueries", data: { name: "Database" } }],
    },
    // Mixed import: the inline type specifier is fine, the value specifier is not.
    {
      filename: "src/extensions/files/components/GroupRow.tsx",
      code: `import {type Model, Q} from '@nozbe/watermelondb';`,
      errors: [{ messageId: "outsideQueries", data: { name: "Q" } }],
    },
    // Extension route, dynamic import.
    {
      filename: "src/extensions/files/routes/files/index.tsx",
      code: `const {Q} = await import('@nozbe/watermelondb');`,
      errors: [{ messageId: "outsideQueries", data: { name: "@nozbe/watermelondb" } }],
    },
    // require() in a component.
    {
      filename: "src/components/GroupList.tsx",
      code: `const {Q} = require('@nozbe/watermelondb');`,
      errors: [{ messageId: "outsideQueries", data: { name: "@nozbe/watermelondb" } }],
    },
  ],
});
