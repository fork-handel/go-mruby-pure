import { createRuleTester } from "./_test_setup.mjs";
import rule from "./test-helper-usage.mjs";

const ruleTester = createRuleTester();

ruleTester.run("test-helper-usage", rule, {
  valid: [
    {
      filename: "src/store/ephemeral_store.test.ts",
      code: `
        import {advanceTimers, disableFakeTimers, enableFakeTimers} from '@test/timer_helpers';
        enableFakeTimers();
        await advanceTimers(1000);
        disableFakeTimers();
      `,
    },
    {
      filename: "src/database/operator/server_data_operator/transformers/resource.test.ts",
      code: `import {createTestConnection} from '@/database/operator/utils/create_test_connection';`,
    },
    {
      // flushAllTimers is the helper form of run-to-exhaustion.
      filename: "src/init/token_refresh.test.ts",
      code: `
        import {flushAllTimers} from '@test/timer_helpers';
        await flushAllTimers();
      `,
    },
    {
      // Mock-call extraction via @test/mock_helpers.
      filename: "src/api/rest/webdav.test.ts",
      code: `
        import {getFirstCall, getLastCall} from '@test/mock_helpers';
        const init = getFirstCall(jest.mocked(client.fetchDavWithRefresh))[1];
        const last = getLastCall(fetchMock);
      `,
    },
    {
      // Collective assertions on .mock.calls as a whole are not extraction.
      filename: "src/managers/session_attributes_manager/index.test.ts",
      code: `expect(jest.mocked(Alert.alert).mock.calls).toHaveLength(1);`,
    },
    {
      // Entity fixtures come from TestHelper; mockClient client mocks are exempt.
      filename: "src/commands/remote/user.test.ts",
      code: `
        const fakeUser = TestHelper.fakeUser({id: 'u1'});
        const mockClient = {getUser: jest.fn()};
      `,
    },
    {
      // jest.requireActual in a factory is the sanctioned way to extend the real module.
      filename: "src/commands/local/user.test.ts",
      code: `
        jest.mock('@/utils/general', () => ({...jest.requireActual('@/utils/general'), generateId: jest.fn()}));
      `,
    },
    {
      // Non-test files are out of scope.
      filename: "src/store/ephemeral_store.ts",
      code: `jest.useFakeTimers();`,
    },
  ],

  invalid: [
    {
      filename: "src/store/ephemeral_store.test.ts",
      code: `jest.useFakeTimers({doNotFake: ['nextTick']});`,
      errors: [{ messageId: "directTimerCall", data: { method: "useFakeTimers" } }],
    },
    {
      filename: "src/managers/session_manager.test.ts",
      code: `jest.advanceTimersByTime(2000);`,
      errors: [{ messageId: "directTimerCall", data: { method: "advanceTimersByTime" } }],
    },
    {
      filename: "src/queries/servers/user.test.ts",
      code: `import {createTestConnection} from '@/database/operator/utils/create_test_connection';`,
      errors: [{ messageId: "createTestConnectionScope" }],
    },
    {
      filename: "src/init/token_refresh.test.ts",
      code: `await jest.runAllTimersAsync();`,
      errors: [{ messageId: "directTimerCall", data: { method: "runAllTimersAsync" } }],
    },
    {
      filename: "src/managers/session_manager.test.ts",
      code: `jest.runAllTimers();`,
      errors: [{ messageId: "directTimerCall", data: { method: "runAllTimers" } }],
    },
    {
      filename: "src/actions/spaces.test.ts",
      code: `jest.runOnlyPendingTimers();`,
      errors: [{ messageId: "directTimerCall", data: { method: "runOnlyPendingTimers" } }],
    },
    {
      filename: "src/api/rest/webdav.test.ts",
      code: `const init = jest.mocked(client.fetchDavWithRefresh).mock.calls[0][1];`,
      errors: [{ messageId: "manualMockCallsIndex" }],
    },
    {
      filename: "src/commands/remote/restore_server.test.ts",
      code: `const fakeUser = {id: 'u1', email: 'u@example.com'};`,
      errors: [{ messageId: "handrolledFakeEntity", data: { name: "fakeUser" } }],
    },
    {
      filename: "src/screens/thing.test.tsx",
      code: `
        jest.mock('./child', () => {
          const React = require('react');
          return {__esModule: true, default: jest.fn()};
        });
      `,
      errors: [{ messageId: "requireInMockFactory" }],
    },
  ],
});
