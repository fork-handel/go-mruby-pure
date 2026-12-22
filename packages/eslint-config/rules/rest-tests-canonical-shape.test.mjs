import { createRuleTester } from "./_test_setup.mjs";
import rule from "./rest-tests-canonical-shape.mjs";

// Fixture: packages/core/client/rest/activities.ts exports exactly one Mix method,
// getActivities, so snippets against activities.test.ts resolve a real sibling.
const ruleTester = createRuleTester();

const filename = "packages/core/client/rest/activities.test.ts";

// Mattermost's app/client/rest pattern: the client under test is built by
// TestHelper.createClient() in beforeAll, never constructed directly.
const clientSetup = `
    beforeAll(() => {
        client = TestHelper.createClient();
        client.doFetch = jest.fn();
    });
`;

const canonical = `
    test('getActivities', async () => {
        const expectedUrl = '';
        const expectedOptions = {method: 'get'};

        await client.getActivities('driveitemid:item1', 10);

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
    });
`;

ruleTester.run("rest-tests-canonical-shape", rule, {
  valid: [
    {
      filename,
      code: `describe('ClientActivities', () => { let client; ${clientSetup} ${canonical} });`,
    },
    // A variant test ('should reject …') may sit alongside the canonical one.
    {
      filename,
      code: `
        describe('ClientActivities', () => {
            let client;
            ${clientSetup}
            ${canonical}
            it('should reject getActivities when the request fails', async () => {
                jest.mocked(client.doFetch).mockRejectedValueOnce(new Error('refused'));
                await expect(client.getActivities('x')).rejects.toThrow('refused');
            });
        });
      `,
    },
    // Sync methods (source builders) make no request: name coverage only.
    {
      filename,
      code: `
        describe('ClientActivities', () => {
            let client;
            ${clientSetup}
            test('getActivities', () => {
                expect(client.getActivities).toBeDefined();
            });
        });
      `,
    },
    // DAV mixes assert the fetchDavWithRefresh seam by URL.
    {
      filename,
      code: `
        describe('ClientActivities', () => {
            let client;
            ${clientSetup}
            test('getActivities', async () => {
                const expectedUrl = '';
                const expectedOptions = {method: 'REPORT'};

                await client.getActivities('driveitemid:item1', 10);

                expect(client.fetchDavWithRefresh).toHaveBeenCalledWith(expectedUrl, expect.any(Function), expect.any(String));
            });
        });
      `,
    },
    // Outside packages/core/client/rest/ the rule does not apply.
    {
      filename: "packages/core/client/base.test.ts",
      code: `describe('ClientBase', () => { test('anything', async () => {}); });`,
    },
  ],

  invalid: [
    // The per-verb fake shape: prose title, no expectedUrl/expectedOptions, fuzzy seam.
    {
      filename,
      code: `
        describe('ClientActivities', () => {
            test('getActivities passes kql and limit', async () => {
                const apiClient = createApiClient();
                apiClient.get.mockResolvedValue({ok: true, code: 200, headers: {}, data: {value: []}});
                const client = new TestClient(apiClient);

                const activities = await client.getActivities('driveitemid:item1', 10);

                expect(apiClient.get).toHaveBeenCalledWith(
                    expect.stringContaining('kql=driveitemid%3Aitem1'),
                    expect.any(Object),
                );
                expect(activities).toEqual([]);
            });
        });
      `,
      errors: [
        { messageId: "missingCreateClient" },
        { messageId: "missingMethodTest", data: { method: "getActivities", mix: "ClientActivitiesMix" } },
        { messageId: "unknownTestName", data: { name: "getActivities passes kql and limit", mix: "ClientActivitiesMix" } },
      ],
    },
    // Canonical naming+arrange, but the assertion is fuzzy instead of exact.
    {
      filename,
      code: `
        describe('ClientActivities', () => {
            let client;
            ${clientSetup}
            test('getActivities', async () => {
                const expectedUrl = '';
                const expectedOptions = {method: 'get'};

                await client.getActivities('driveitemid:item1', 10);

                expect(client.doFetch).toHaveBeenCalledWith(expect.stringContaining(expectedUrl), expect.any(Object));
            });
        });
      `,
      errors: [{ messageId: "missingSeamAssertion", data: { name: "getActivities" } }],
    },
    // expectedOptions without a method key is not the canonical options object.
    {
      filename,
      code: `
        describe('ClientActivities', () => {
            let client;
            ${clientSetup}
            test('getActivities', async () => {
                const expectedUrl = '';
                const expectedOptions = {body: {}};

                await client.getActivities('driveitemid:item1', 10);

                expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
            });
        });
      `,
      errors: [{ messageId: "missingExpectedOptions", data: { name: "getActivities" } }],
    },
    // A test named after nothing in the Mix, and the method itself untested.
    {
      filename,
      code: `
        describe('ClientActivities', () => {
            let client;
            ${clientSetup}
            test('does a thing', async () => {});
        });
      `,
      errors: [
        { messageId: "missingMethodTest", data: { method: "getActivities", mix: "ClientActivitiesMix" } },
        { messageId: "unknownTestName", data: { name: "does a thing", mix: "ClientActivitiesMix" } },
      ],
    },
    // A variant test does not substitute for the canonical same-named test.
    {
      filename,
      code: `
        describe('ClientActivities', () => {
            let client;
            ${clientSetup}
            it('should reject getActivities when the request fails', async () => {
                await expect(client.getActivities('x')).rejects.toThrow('refused');
            });
        });
      `,
      errors: [{ messageId: "missingMethodTest", data: { method: "getActivities", mix: "ClientActivitiesMix" } }],
    },
    // Constructing the client directly instead of via TestHelper.createClient().
    {
      filename,
      code: `
        describe('ClientActivities', () => {
            let client;
            ${clientSetup}
            test('getActivities', async () => {
                const direct = new Client({} as any);
                const expectedUrl = '';
                const expectedOptions = {method: 'get'};

                await direct.getActivities('driveitemid:item1', 10);

                expect(direct.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
            });
        });
      `,
      errors: [{ messageId: "forbiddenNewClient" }],
    },
  ],
});
