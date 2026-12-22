import { createRuleTester } from "./_test_setup.mjs";
import rule from "./observe-single-unwraps.mjs";

const ruleTester = createRuleTester();

const filename = "packages/core/queries/servers/group.ts";

ruleTester.run("observe-single-unwraps", rule, {
  valid: [
    // The mattermost shape (observeUser / observeFileById): take(1), observe,
    // switchMap to result[0].observe() with an of$(undefined) fallback.
    {
      filename,
      code: `
        export const observeGroup = (database, id) => {
          return database.get(GROUP).query(Q.where('id', id), Q.take(1)).observe().pipe(
            switchMap((result) => (result.length ? result[0].observe() : of$(undefined))),
          );
        };
      `,
    },
    // Arrow with expression body, same shape.
    {
      filename,
      code: `
        export const observeDrive = (database, driveId) =>
          database.get(DRIVE).query(Q.where('id', driveId), Q.take(1)).observe()
            .pipe(switchMap((result) => (result.length ? result[0].observe() : of$(undefined))));
      `,
    },
    // Function declaration, same shape.
    {
      filename,
      code: `
        export function observeShare(database, shareId) {
          return database.get(SHARE).query(Q.where('id', shareId), Q.take(1)).observe().pipe(
            switchMap((result) => (result.length ? result[0].observe() : of$(undefined))),
          );
        }
      `,
    },
    // Plural list observer: no take(1), observeWithColumns returning the array is correct.
    {
      filename,
      code: `
        export const observeGroups = (database) => {
          return queryAllGroups(database).observeWithColumns(GROUP_LIST_COLUMNS);
        };
      `,
    },
    // No take(1) in the chain (single-row-ness lives inside querySystemValue):
    // a value-mapping observer is not this rule's business.
    {
      filename,
      code: `
        export const observeConfigValue = (database, key) => {
          return queryConfigValue(database, key).observeWithColumns(['value']).pipe(
            switchMap((result) => of$(result.length ? result[0].value : undefined)),
          );
        };
      `,
    },
    // Delegating to another observe*: no query chain to unwrap here.
    {
      filename,
      code: `
        export const observeCurrentUser = (database) => {
          return observeCurrentUserId(database).pipe(switchMap((id) => observeUser(database, id)));
        };
      `,
    },
    // Outside packages/core/queries the rule does not apply.
    {
      filename: "packages/core/database/subscription/servers.ts",
      code: `
        export const observeThing = (database, id) =>
          database.get(THING).query(Q.where('id', id), Q.take(1)).observeWithColumns(['name']);
      `,
    },
    // Test files are fixtures, not the pattern.
    {
      filename: "packages/core/queries/servers/group.test.ts",
      code: `
        export const observeGroup = (database, id) =>
          database.get(GROUP).query(Q.where('id', id), Q.take(1)).observeWithColumns(GROUP_LIST_COLUMNS);
      `,
    },
  ],

  invalid: [
    // The class this rule exists for: take(1) + observeWithColumns returned bare.
    {
      filename,
      code: `
        export const observeGroup = (database, id) => {
          return database.get(GROUP).query(Q.where('id', id), Q.take(1)).observeWithColumns(GROUP_LIST_COLUMNS);
        };
      `,
      errors: [{ messageId: "unwrap", data: { name: "observeGroup" } }],
    },
    // Bare .observe() on a take(1) query: still the array.
    {
      filename,
      code: `
        export const observeShare = (database, shareId) =>
          database.get(SHARE).query(Q.where('id', shareId), Q.take(1)).observe();
      `,
      errors: [{ messageId: "unwrap", data: { name: "observeShare" } }],
    },
    // A pipe that does not unwrap (distinctUntilChanged over the array) still fails.
    {
      filename,
      code: `
        export const observeActivity = (database, activityId) => {
          return database.get(ACTIVITY).query(Q.where('id', activityId), Q.take(1))
            .observeWithColumns(['activity_id', 'times', 'template'])
            .pipe(distinctUntilChanged());
        };
      `,
      errors: [{ messageId: "unwrap", data: { name: "observeActivity" } }],
    },
    // Function declaration form.
    {
      filename,
      code: `
        export function observeApplication(database, applicationId) {
          return database.get(APPLICATION).query(Q.where('id', applicationId), Q.take(1))
            .observeWithColumns(APPLICATION_LIST_COLUMNS);
        }
      `,
      errors: [{ messageId: "unwrap", data: { name: "observeApplication" } }],
    },
    // switchMap present, but it maps the array instead of observing result[0].
    {
      filename,
      code: `
        export const observeTag = (database, tagId) => {
          return database.get(TAG).query(Q.where('id', tagId), Q.take(1)).observe().pipe(
            switchMap((result) => (result.length ? of$(result[0]) : of$(undefined))),
          );
        };
      `,
      errors: [{ messageId: "unwrap", data: { name: "observeTag" } }],
    },
  ],
});
