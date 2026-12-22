import { createRuleTester } from "./_test_setup.mjs";
import rule from "./actions-tests-canonical-shape.mjs";

// Fixture: packages/core/commands/remote/activity.ts exports fetchActivities and talks to
// NetworkManager, so snippets against activity.test.ts resolve a real sibling.
const ruleTester = createRuleTester();

const filename = "packages/core/commands/remote/activity.test.ts";

// Mattermost's remote pattern (app/actions/remote/channel.test.ts): a shared
// module-scope mockClient wired by assignment in beforeAll against the real
// NetworkManager, raw DatabaseManager.init in beforeEach.
const fileSetup = `
    jest.mock('@plaatfm/core/utils/log');
    jest.mock('@plaatfm/core/utils/errors');

    const serverUrl = 'baseHandler.test.com';
    let operator;

    const mockClient = {
        getActivities: jest.fn(),
    };

    beforeAll(() => {
        // @ts-ignore
        NetworkManager.getClient = () => mockClient;
    });

    beforeEach(async () => {
        jest.clearAllMocks();
        await DatabaseManager.init([serverUrl]);
        operator = DatabaseManager.serverDatabases[serverUrl].operator;
    });
`;

const canonicalDescribe = `
    describe('fetchActivities', () => {
        it('should fetch activities successfully', async () => {
            mockClient.getActivities.mockResolvedValue([]);

            const result = await fetchActivities(serverUrl, 'kql');

            expect(mockClient.getActivities).toHaveBeenCalledWith('kql');
            expect(result).toEqual({});
        });

        it('should handle error during fetchActivities', async () => {
            mockClient.getActivities.mockRejectedValue(new Error('boom'));

            const result = await fetchActivities(serverUrl, 'kql');

            expect(result).toEqual({error: expect.any(Error)});
        });
    });
`;

ruleTester.run("actions-tests-canonical-shape", rule, {
  valid: [
    {
      filename,
      code: `${fileSetup} ${canonicalDescribe}`,
    },
  ],

  invalid: [
    // Automocking the network manager instead of assigning getClient in
    // beforeAll, inside a wrapper describe with mocked DatabaseManager.
    {
      filename,
      code: `
        jest.mock('@plaatfm/core/managers/network_manager', () => ({__esModule: true, default: {getClient: jest.fn()}}));

        beforeEach(() => {
            jest.clearAllMocks();
            (NetworkManager.getClient as jest.Mock).mockReturnValue(mockClient);
        });

        describe('remote/activity', () => {
            it('fetchActivities - base case', async () => {
                const result = await fetchActivities(serverUrl, 'kql');
                expect(result.error).toBeUndefined();
            });
        });
      `,
      errors: [
        { messageId: "forbiddenNetworkAutomock" },
        { messageId: "missingMockClient" },
        { messageId: "missingGetClientAssignment" },
        { messageId: "missingLogMock" },
        { messageId: "missingErrorsMock" },
        { messageId: "missingDbInit" },
        { messageId: "missingFunctionDescribe", data: { fn: "fetchActivities", logical: "activity.ts" } },
      ],
    },
    // Flat describe present, but no test configures the shared mockClient.
    {
      filename,
      code: `
        ${fileSetup}

        describe('fetchActivities', () => {
            it('should fetch activities successfully', async () => {
                const result = await fetchActivities(serverUrl, 'kql');
                expect(result).toEqual({});
            });
        });
      `,
      errors: [
        { messageId: "missingMockClientSetup", data: { fn: "fetchActivities" } },
        { messageId: "missingErrorTest", data: { fn: "fetchActivities" } },
      ],
    },
    // Canonical success test, but no rejection test.
    {
      filename,
      code: `
        ${fileSetup}

        describe('fetchActivities', () => {
            it('should fetch activities successfully', async () => {
                mockClient.getActivities.mockResolvedValue([]);

                const result = await fetchActivities(serverUrl, 'kql');

                expect(result).toEqual({});
            });
        });
      `,
      errors: [{ messageId: "missingErrorTest", data: { fn: "fetchActivities" } }],
    },
    // Per-test mockClient literals instead of the shared module-scope one.
    {
      filename,
      code: `
        describe('fetchActivities', () => {
            it('should fetch activities successfully', async () => {
                const mockClient = {getActivities: jest.fn().mockResolvedValue([])};
                (NetworkManager.getClient as jest.Mock).mockReturnValue(mockClient);

                const result = await fetchActivities(serverUrl, 'kql');

                expect(result).toEqual({});
            });

            it('should handle error during fetchActivities', async () => {
                const mockClient = {getActivities: jest.fn().mockRejectedValue(new Error('boom'))};
                (NetworkManager.getClient as jest.Mock).mockReturnValue(mockClient);

                const result = await fetchActivities(serverUrl, 'kql');

                expect(result).toEqual({error: expect.any(Error)});
            });
        });
      `,
      errors: [
        { messageId: "missingMockClient" },
        { messageId: "missingGetClientAssignment" },
        { messageId: "missingLogMock" },
        { messageId: "missingErrorsMock" },
        { messageId: "missingClearMocks" },
        { messageId: "missingDbInit" },
        { messageId: "missingMockClientSetup", data: { fn: "fetchActivities" } },
        { messageId: "forbiddenPerTestMockClient" },
        { messageId: "forbiddenPerTestMockClient" },
      ],
    },
  ],
});
