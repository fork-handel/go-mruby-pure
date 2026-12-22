import { createRuleTester } from "./_test_setup.mjs";
import rule from "./actions-catch-logs-errors.mjs";

const ruleTester = createRuleTester();

ruleTester.run("actions-catch-logs-errors", rule, {
  valid: [
    {
      filename: "packages/core/commands/remote/drive.ts",
      code: `
        export const fetchDrives = async () => {
            try { await thing(); } catch (error) {
                logDebug('error on fetchDrives', getFullErrorMessage(error));
                return {error};
            }
        };
      `,
    },
    {
      filename: "packages/core/commands/local/system.ts",
      code: `
        export const setCurrentUserId = async () => {
            try { await thing(); } catch (error) {
                logError('Failed setCurrentUserId', error);
                return {error};
            }
        };
      `,
    },
    // Outside packages/core/commands/ the rule does not apply.
    {
      filename: "packages/core/queries/servers/drive.ts",
      code: `
        export const prepareDeleteDrive = async () => {
            try { await thing(); } catch { return []; }
        };
      `,
    },
    // Test files are exempt (their catches are assertions, not boundaries).
    {
      filename: "packages/core/commands/remote/drive.test.ts",
      code: `
        export const helper = async () => {
            try { await thing(); } catch { return null; }
        };
      `,
    },
  ],

  invalid: [
    // Remote catch that swallows without logging.
    {
      filename: "packages/core/commands/remote/drive.ts",
      code: `
        export const fetchDrives = async () => {
            try { await thing(); } catch (error) {
                return {error};
            }
        };
      `,
      errors: [{ messageId: "missingRemoteLog", data: { param: "error" } }],
    },
    // Remote catch logging the raw error instead of unwrapping it.
    {
      filename: "packages/core/commands/remote/drive.ts",
      code: `
        export const fetchDrives = async () => {
            try { await thing(); } catch (error) {
                logDebug('error on fetchDrives', error);
                return {error};
            }
        };
      `,
      errors: [{ messageId: "missingRemoteLog", data: { param: "error" } }],
    },
    // Remote catch with the local form (logError, no unwrap).
    {
      filename: "packages/core/commands/remote/drive.ts",
      code: `
        export const fetchDrives = async () => {
            try { await thing(); } catch (error) {
                logError('Failed fetchDrives', error);
                return {error};
            }
        };
      `,
      errors: [{ messageId: "missingRemoteLog", data: { param: "error" } }],
    },
    // Local catch that doesn't log the caught error.
    {
      filename: "packages/core/commands/local/system.ts",
      code: `
        export const setCurrentUserId = async () => {
            try { await thing(); } catch (error) {
                return {error};
            }
        };
      `,
      errors: [{ messageId: "missingLocalLog", data: { param: "error" } }],
    },
  ],
});
