import { createRuleTester } from "./_test_setup.mjs";
import rule from "./local-actions-tests-canonical-shape.mjs";

// Fixture: packages/core/commands/local/system.ts exports setCurrentUserId,
// setCurrentDriveId and storeConfig — all DatabaseManager-backed with
// catches — so snippets against system.test.ts resolve a real sibling.
const ruleTester = createRuleTester();

const testFile = "packages/core/commands/local/system.test.ts";

const trio = (fn) => `
    describe('${fn}', () => {
        it('should handle not found database', async () => {
            const result = await ${fn}('foo', 'x1');
            expect(result.error).toBeTruthy();
        });

        it('should act successfully', async () => {
            const result = await ${fn}(serverUrl, 'x1');
            expect(result.error).toBeUndefined();
        });

        it('should handle database errors', async () => {
            jest.spyOn(operator, 'handleSystem').mockRejectedValueOnce(new Error('boom'));
            const result = await ${fn}(serverUrl, 'x1');
            expect(result.error).toBeTruthy();
        });
    });
`;

const canonical = `
    beforeEach(async () => {
        await DatabaseManager.init([serverUrl]);
        operator = DatabaseManager.serverDatabases[serverUrl].operator;
    });

    afterEach(async () => {
        await DatabaseManager.destroyServerDatabase(serverUrl);
    });

    ${trio("setCurrentUserId")}
    ${trio("setCurrentDriveId")}
    ${trio("storeConfig")}
`;

ruleTester.run("local-actions-tests-canonical-shape", rule, {
  valid: [
    {
      filename: testFile,
      code: canonical,
    },
    // A local module whose sibling test exists passes the existence check.
    {
      filename: "packages/core/commands/local/system.ts",
      code: `export async function setCurrentUserId() {}`,
    },
  ],

  invalid: [
    // The pre-canonical shape: mocked manager, hand-rolled mock operator,
    // one grouped describe, base cases only.
    {
      filename: testFile,
      code: `
        jest.mock('@plaatfm/core/database/manager', () => ({__esModule: true, default: {getServerDatabaseAndOperator: jest.fn()}}));

        beforeEach(() => {
            jest.clearAllMocks();
            (DatabaseManager.getServerDatabaseAndOperator as jest.Mock).mockReturnValue({operator: mockOperator});
        });

        describe('local/system', () => {
            it('setCurrentUserId - base case', async () => {
                const result = await setCurrentUserId(serverUrl, 'u1');
                expect(result.error).toBeUndefined();
            });
        });
      `,
      errors: [
        { messageId: "forbiddenDatabaseManagerMock" },
        { messageId: "missingDbInit" },
        { messageId: "missingFunctionDescribe", data: { fn: "setCurrentUserId", logical: "system.ts" } },
        { messageId: "missingFunctionDescribe", data: { fn: "setCurrentDriveId", logical: "system.ts" } },
        { messageId: "missingFunctionDescribe", data: { fn: "storeConfig", logical: "system.ts" } },
      ],
    },
    // Canonical setup, but one action has no error-path test.
    {
      filename: testFile,
      code: `
        beforeEach(async () => { await DatabaseManager.init([serverUrl]); });

        describe('setCurrentUserId', () => {
            it('should handle not found database', async () => {});
            it('should act successfully', async () => {});
        });

        ${trio("setCurrentDriveId")}
        ${trio("storeConfig")}
      `,
      errors: [{ messageId: "missingErrorTest", data: { fn: "setCurrentUserId" } }],
    },
    // Canonical setup, but no not-found-database test for storeConfig.
    {
      filename: testFile,
      code: `
        beforeEach(async () => { await DatabaseManager.init([serverUrl]); });

        ${trio("setCurrentUserId")}
        ${trio("setCurrentDriveId")}

        describe('storeConfig', () => {
            it('should act successfully', async () => {});
            it('should handle database errors', async () => {
                jest.spyOn(operator, 'handleConfigs').mockRejectedValueOnce(new Error('boom'));
            });
        });
      `,
      errors: [{ messageId: "missingNotFoundDbTest", data: { fn: "storeConfig" } }],
    },
    // A local module with no sibling test file. The logical name is
    // intentionally nonexistent in the tree so the case stays hermetic as
    // real modules (wipe.ts included) gain their test files.
    {
      filename: "packages/core/commands/local/wipeMissingTestFixture.ts",
      code: `
        export const wipeServerDatabaseWithRetry = async (serverUrl: string) => {
          try {
            const {operator} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
            await operator.batchRecords([], 'wipe');
            return {success: true};
          } catch (error) {
            return {error};
          }
        };
      `,
      errors: [{ messageId: "missingTest" }],
    },
  ],
});
