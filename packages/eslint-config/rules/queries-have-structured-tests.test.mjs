import { createRuleTester } from "./_test_setup.mjs";
import rule from "./queries-have-structured-tests.mjs";

// Fixtures lean on a real module: packages/core/queries/servers/entry.ts exports the
// single function prepareEntryModelsForDeletion, and entry.test.ts exists on
// disk, so RuleTester snippets against those filenames resolve a real sibling.
const ruleTester = createRuleTester();

const sourceFile = "packages/core/queries/servers/entry.ts";
const testFile = "packages/core/queries/servers/entry.test.ts";

ruleTester.run("queries-have-structured-tests", rule, {
  valid: [
    // The shape the rule asks for: top-level '<Query> Queries', then one
    // nested describe per method holding its.
    {
      filename: testFile,
      code: `
        describe('Entry Queries', () => {
          describe('prepareEntryModelsForDeletion', () => {
            it('prepares models for deletion', () => {});
          });
        });
      `,
    },
    // A source file whose sibling test exists passes the existence check.
    {
      filename: sourceFile,
      code: `export async function prepareEntryModelsForDeletion() {}`,
    },
    // Types-only modules export no functions: nothing to structure.
    {
      filename: "packages/core/queries/useVideoStream.types.ts",
      code: `export type VideoStream = {ready: boolean};`,
    },
    // Integration tests are scenario suites, exempt from the structure.
    {
      filename: "packages/core/queries/servers/role.integration.test.ts",
      code: `describe('role queries against the database', () => { it('reads roles', () => {}); });`,
    },
    // A test with no sibling source module (deletion_cascade.test.ts) is free-form.
    {
      filename: "packages/core/queries/servers/deletion_cascade.test.ts",
      code: `describe('deletion cascades', () => { it('deletes dependents', () => {}); });`,
    },
    // Outside packages/core/queries/ the rule does not apply.
    {
      filename: "src/actions/thing.ts",
      code: `export const thing = () => 1;`,
    },
  ],

  invalid: [
    // No sibling test at all. (Filename is deliberately not a real module:
    // pointing this at a real queries source breaks the fixture whenever a
    // sibling test is added for it in the tree, as happened for app/global.)
    {
      filename: "packages/core/queries/servers/zz_missing_sibling_fixture.ts",
      code: `export const getGlobal = () => 1;`,
      errors: [
        {
          messageId: "missingTest",
          data: {
            logical: "zz_missing_sibling_fixture",
            test: "zz_missing_sibling_fixture.test.ts",
            expected: "Zz Missing Sibling Fixture Queries",
            methods: "getGlobal",
          },
        },
      ],
    },
    // Method describe at top level, no '<Query> Queries' wrapper.
    {
      filename: testFile,
      code: `
        describe('prepareEntryModelsForDeletion', () => {
          it('prepares models for deletion', () => {});
        });
      `,
      errors: [
        {
          messageId: "missingTopLevel",
          data: { expected: "Entry Queries", logical: "entry.ts", found: "'prepareEntryModelsForDeletion'" },
        },
      ],
    },
    // Top level present, method describe missing.
    {
      filename: testFile,
      code: `
        describe('Entry Queries', () => {
          describe('somethingElse', () => {
            it('does a thing', () => {});
          });
        });
      `,
      errors: [
        {
          messageId: "missingMethodDescribe",
          data: { method: "prepareEntryModelsForDeletion", expected: "Entry Queries", logical: "entry.ts" },
        },
      ],
    },
    // A paired describe ('getX / observeX', mattermost's shorthand) is not a
    // per-method describe.
    {
      filename: testFile,
      code: `
        describe('Entry Queries', () => {
          describe('prepareEntryModelsForDeletion / prepareOther', () => {
            it('prepares models', () => {});
          });
        });
      `,
      errors: [
        {
          messageId: "missingMethodDescribe",
          data: { method: "prepareEntryModelsForDeletion", expected: "Entry Queries", logical: "entry.ts" },
        },
      ],
    },
    // The drive.test.ts empty-stub shape: describe present, no test inside.
    {
      filename: testFile,
      code: `
        describe('Entry Queries', () => {
          describe('prepareEntryModelsForDeletion', () => {});
        });
      `,
      errors: [{ messageId: "emptyMethodDescribe", data: { method: "prepareEntryModelsForDeletion" } }],
    },
    // A second top-level describe beside the expected one (the
    // 'post query helpers' shape) fails even when the expected block is right.
    {
      filename: testFile,
      code: `
        describe('Entry Queries', () => {
          describe('prepareEntryModelsForDeletion', () => {
            it('prepares models for deletion', () => {});
          });
        });
        describe('entry query helpers', () => {
          it('helps', () => {});
        });
      `,
      errors: [{ messageId: "unexpectedTopLevel", data: { name: "entry query helpers", expected: "Entry Queries" } }],
    },
  ],
});
