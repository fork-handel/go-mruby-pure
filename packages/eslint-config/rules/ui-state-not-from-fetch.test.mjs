import { createRuleTester } from "./_test_setup.mjs";
import rule from "./ui-state-not-from-fetch.mjs";

const ruleTester = createRuleTester();

const route = "src/extensions/admin-settings/routes/admin-settings/spaces.tsx";

ruleTester.run("ui-state-not-from-fetch", rule, {
  valid: [
    // Sync trigger: fetch fires, nothing is read back into state.
    {
      filename: route,
      code: `
        import {fetchAllDrives} from '@plaatfm/core/commands/remote/drive';
        useDidMount(() => { void fetchAllDrives(serverUrl); });
        const [selectedIds, setSelectedIds] = useState([]);
        setSelectedIds(ids);
      `,
    },
    // Error branching on the return value is the legal use.
    {
      filename: route,
      code: `
        import {fetchAllDrives} from '@plaatfm/core/commands/remote/drive';
        const [error, setError] = useState();
        const res = await fetchAllDrives(serverUrl);
        if ('error' in res && res.error) setError(res.error);
        setError(undefined);
      `,
    },
    // fetchPermissions syncs `permissions` but not `roles` (no table for the
    // allowed-roles set): the transient prop may feed state.
    {
      filename: "src/extensions/files/components/sidebar/FileShares.tsx",
      code: `
        import {fetchPermissions} from '@plaatfm/core/commands/remote/share';
        const [roles, setRoles] = useState([]);
        const permRes = await fetchPermissions(serverUrl, driveId, itemId);
        const allowedRoles = 'roles' in permRes ? permRes.roles : undefined;
        if (allowedRoles?.length) setRoles(allowedRoles);
      `,
    },
    // The `'error' in result` guard itself is not consumption (projects.tsx pattern).
    {
      filename: "src/extensions/files/routes/files/spaces/projects.tsx",
      code: `
        import {fetchDrives} from '@plaatfm/core/commands/remote/drive';
        const [error, setError] = useState();
        const result = await fetchDrives(serverUrl);
        setError('error' in result ? result.error : undefined);
      `,
    },
    // Transient server searches are not DB collections.
    {
      filename: "src/extensions/files/components/sidebar/collaborators/invite/InviteCollaboratorForm.tsx",
      code: `
        import {searchUsers} from '@plaatfm/core/commands/remote/user';
        const [users, setUsers] = useState([]);
        const {users: list} = await searchUsers(serverUrl, term);
        setUsers(list ?? []);
      `,
    },
    // Outside UI files the rule does not apply (action layer composes freely).
    {
      filename: "packages/core/commands/remote/retry.ts",
      code: `
        import {fetchMyTeams} from '@plaatfm/core/commands/remote/team';
        const [teams, setTeams] = useState([]);
        const res = await fetchMyTeams(serverUrl, true);
        setTeams(res.teams);
      `,
    },
  ],

  invalid: [
    // Admin spaces: drives snapshot from the fetch return.
    {
      filename: route,
      code: `
        import {fetchAllDrives} from '@plaatfm/core/commands/remote/drive';
        const [spaceModels, setSpaceModels] = useState([]);
        const loadSpaces = async () => {
          const res = await fetchAllDrives(serverUrl);
          if (res && 'drives' in res && res.drives) setSpaceModels(res.drives);
        };
      `,
      errors: [{ messageId: "fromFetch", data: { setter: "setSpaceModels", source: "res" } }],
    },
    // Admin spaces: members.
    {
      filename: route,
      code: `
        import {fetchPermissions} from '@plaatfm/core/commands/remote/share';
        const [permissions, setPermissions] = useState([]);
        const res = await fetchPermissions(serverUrl, single.id, undefined, true);
        if ('permissions' in res && res.permissions) setPermissions(res.permissions);
      `,
      errors: [{ messageId: "fromFetch", data: { setter: "setPermissions", source: "res" } }],
    },
    // Destructured synced prop is the payload itself.
    {
      filename: "src/extensions/files/components/sidebar/links/FileLinks.tsx",
      code: `
        import {fetchPermissions} from '@plaatfm/core/commands/remote/share';
        const [permissions, setPermissions] = useState([]);
        const {permissions: list} = await fetchPermissions(serverUrl, driveId, itemId);
        setPermissions(list);
      `,
      errors: [{ messageId: "fromFetch", data: { setter: "setPermissions", source: "list" } }],
    },
    // Promise.all + .then parameter (admin spaces roles).
    {
      filename: route,
      code: `
        import {fetchRoleDefinitions} from '@plaatfm/core/commands/remote/role';
        const [roles, setRoles] = useState([]);
        Promise.all([loadSpaces(), fetchRoleDefinitions(serverUrl, true)]).then(([, rolesRes]) => {
          if (rolesRes && 'roleDefinitions' in rolesRes && rolesRes.roleDefinitions) setRoles(rolesRes.roleDefinitions);
        });
      `,
      errors: [{ messageId: "fromFetch", data: { setter: "setRoles", source: "rolesRes" } }],
    },
    // Promise.all destructured element.
    {
      filename: route,
      code: `
        import {fetchRoleDefinitions} from '@plaatfm/core/commands/remote/role';
        const [roles, setRoles] = useState([]);
        const [rolesResult] = await Promise.all([fetchRoleDefinitions(serverUrl, true)]);
        setRoles(rolesResult.roleDefinitions ?? []);
      `,
      errors: [{ messageId: "fromFetch", data: { setter: "setRoles", source: "rolesResult" } }],
    },
  ],
});
