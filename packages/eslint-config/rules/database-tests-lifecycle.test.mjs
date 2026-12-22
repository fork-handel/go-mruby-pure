import { createRuleTester } from "./_test_setup.mjs";
import rule from "./database-tests-lifecycle.mjs";

const ruleTester = createRuleTester();

const testFile = "packages/core/queries/servers/user.test.ts";

ruleTester.run("database-tests-lifecycle", rule, {
  valid: [
    // The canonical pairing: init in beforeEach, destroy in afterEach.
    {
      filename: testFile,
      code: `
        beforeEach(async () => { await DatabaseManager.init([serverUrl]); });
        afterEach(async () => { await DatabaseManager.destroyServerDatabase(serverUrl); });
      `,
    },
    // beforeAll/afterAll pairing (suite-scoped database).
    {
      filename: "packages/core/database/operator/base_data_operator.test.ts",
      code: `
        beforeAll(async () => { await DatabaseManager.init([serverUrl]); });
        afterAll(async () => { await DatabaseManager.destroyServerDatabase(serverUrl); });
      `,
    },
    // Per-scenario databases: init and destroy inside the same test.
    {
      filename: "packages/core/queries/servers/drive.test.ts",
      code: `
        it('should x', async () => {
          await DatabaseManager.init(['https://x.example.com']);
          await DatabaseManager.destroyServerDatabase('https://x.example.com');
        });
      `,
    },
    // init([]) is the app database only: no server teardown exists for it.
    {
      filename: "packages/core/database/operator/app_data_operator/index.test.ts",
      code: `
        beforeAll(async () => { await DatabaseManager.init([]); });
      `,
    },
    // The manager's own suites are exempt: init/destroy are under test there.
    {
      filename: "packages/core/database/manager/index.test.ts",
      code: `
        beforeAll(async () => { await DatabaseManager.init(serverUrls); });
      `,
    },
    // Non-test files and files that never init are out of scope.
    {
      filename: "packages/core/store/ephemeral_store.test.ts",
      code: `it('x', () => {});`,
    },
  ],

  invalid: [
    {
      filename: testFile,
      code: `
        beforeEach(async () => { await DatabaseManager.init([serverUrl]); });
      `,
      errors: [{ messageId: "missingAfterEach" }],
    },
    {
      // Mismatched pairing: beforeAll init with only an afterEach destroy.
      filename: testFile,
      code: `
        beforeAll(async () => { await DatabaseManager.init([serverUrl]); });
        afterEach(async () => { await DatabaseManager.destroyServerDatabase(serverUrl); });
      `,
      errors: [{ messageId: "missingAfterAll" }],
    },
    {
      filename: "packages/core/queries/servers/drive.test.ts",
      code: `
        it('should x', async () => {
          await DatabaseManager.init(['https://x.example.com']);
        });
      `,
      errors: [{ messageId: "missingInTest" }],
    },
    {
      filename: testFile,
      code: `await DatabaseManager.init([serverUrl]);`,
      errors: [{ messageId: "initOutsideHook" }],
    },
  ],
});
