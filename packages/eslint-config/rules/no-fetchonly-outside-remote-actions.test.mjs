import { createRuleTester } from "./_test_setup.mjs";
import rule from "./no-fetchonly-outside-remote-actions.mjs";

const ruleTester = createRuleTester();

ruleTester.run("no-fetchonly-outside-remote-actions", rule, {
  valid: [
    // Inside the remote-actions layer: a parent action fetching transiently
    // to decide and store itself (mattermost retryInitialTeamAndChannel).
    {
      filename: "packages/core/commands/remote/retry.ts",
      code: `
        import {fetchMyPreferences} from '@plaatfm/core/commands/remote/preference';
        await fetchMyPreferences(serverUrl, true);
      `,
    },
    // The boundary default: screens sync with fetchOnly=false (or omitted).
    {
      filename: "src/extensions/admin-settings/routes/admin-settings/spaces.tsx",
      code: `
        import {fetchAllDrives} from '@plaatfm/core/commands/remote/drive';
        useDidMount(() => { void fetchAllDrives(serverUrl); });
      `,
    },
    {
      filename: "src/extensions/files/routes/files/shares/with-others.tsx",
      code: `
        import {fetchSharedByMe} from '@plaatfm/core/commands/remote/resource';
        await fetchSharedByMe(serverUrl, false);
      `,
    },
    // Semantic remote actions hide the fetchOnly=true internally.
    {
      filename: "src/extensions/admin-settings/components/users/sidebar/EditPanel.tsx",
      code: `
        import {fetchUserByUsername} from '@plaatfm/core/commands/remote/user';
        const {user: existing} = await fetchUserByUsername(serverUrl, name);
      `,
    },
    // Non-fetch remote actions are not fetchOnly-shaped, even with a trailing true.
    {
      filename: "src/extensions/files/components/Thing.tsx",
      code: `
        import {deletePermission} from '@plaatfm/core/commands/remote/share';
        await deletePermission(serverUrl, driveId, itemId, permissionId, true);
      `,
    },
    // Tests assert the no-write mode directly.
    {
      filename: "packages/core/commands/remote/share.test.ts",
      code: `
        import {fetchPermissions} from '@plaatfm/core/commands/remote/share';
        await fetchPermissions(serverUrl, 'd1', 'i1', true);
      `,
    },
    // Imports from elsewhere are not remote fetch actions.
    {
      filename: "src/components/Thing.tsx",
      code: `
        import {fetchThing} from '@plaatfm/core/client/thing';
        await fetchThing(serverUrl, true);
      `,
    },
  ],

  invalid: [
    // The admin-spaces pattern: screen fetches members fetchOnly and renders the payload.
    {
      filename: "src/extensions/admin-settings/routes/admin-settings/spaces.tsx",
      code: `
        import {fetchPermissions} from '@plaatfm/core/commands/remote/share';
        const res = await fetchPermissions(serverUrl, single.id, undefined, true);
        if ('permissions' in res && res.permissions) setPermissions(res.permissions);
      `,
      errors: [{ messageId: "fetchOnly", data: { name: "fetchPermissions" } }],
    },
    // Role definitions fetched fetchOnly into screen state.
    {
      filename: "src/extensions/files/routes/files/shares/with-others.tsx",
      code: `
        import {fetchRoleDefinitions} from '@plaatfm/core/commands/remote/role';
        const rolesResult = await fetchRoleDefinitions(serverUrl, true);
      `,
      errors: [{ messageId: "fetchOnly", data: { name: "fetchRoleDefinitions" } }],
    },
    // Even lookups are action-layer business in mattermost (fetchChannelByName
    // is called by a remote action, not a screen).
    {
      filename: "src/app/(logged_in)/(dialog)/edit-group.tsx",
      code: `
        import {fetchGroupById} from '@plaatfm/core/commands/remote/group';
        const {group: existing} = await fetchGroupById(serverUrl, name, true);
      `,
      errors: [{ messageId: "fetchOnly", data: { name: "fetchGroupById" } }],
    },
    // Promise.all does not launder it.
    {
      filename: "src/extensions/files/components/sidebar/FileShares.tsx",
      code: `
        import {fetchPermissions} from '@plaatfm/core/commands/remote/share';
        import {fetchRoleDefinitions} from '@plaatfm/core/commands/remote/role';
        const [permRes, rolesRes] = await Promise.all([
          fetchPermissions(serverUrl, driveId, itemId, true),
          fetchRoleDefinitions(serverUrl, true),
        ]);
      `,
      errors: [
        { messageId: "fetchOnly", data: { name: "fetchPermissions" } },
        { messageId: "fetchOnly", data: { name: "fetchRoleDefinitions" } },
      ],
    },
  ],
});
