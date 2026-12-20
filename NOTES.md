## Database

* What happens when a record is
    * deleted?
        * are there links/dependencies?
    * created?
        * is there state?
    * updated?
        * is there state?

### Deletion dependencies

From `docs/database/schema.svg` (WatermelonDB `belongs_to`/`has_many` associations).

#### App database

| Table | Other records to delete |
|---|---|
| `Info` | None |
| `Global` | None |
| `Servers` | No FK rows in the app DB. If this is a configured server, also remove its server database (every row in all 14 server tables below) and its stored credentials/session state. |

#### Server database

| Table | Other records to delete |
|---|---|
| `System` | None |
| `Config` | None |
| `Application` | None |
| `Activity` | None |
| `Role` | None |
| `Share` | None |
| `ResourceTag` | None |
| `GroupMembership` | None |
| `Preference` | None |
| `Tag` | `ResourceTag` rows where `tag` matches (`ResourceTag.tag` -> `Tag.id`) |
| `Group` | `GroupMembership` rows where `group_id` matches |
| `Resource` | `Share` rows where `resource_id` matches; `ResourceTag` rows where `resource_id` matches |
| `Drive` | `Resource` rows where `drive_id` matches; `Share` rows where `drive_id` matches; `Share` rows for those resources; `ResourceTag` rows for those resources |
| `User` | `GroupMembership` rows where `user_id` matches; `Preference` rows where `user_id` matches; `Drive` rows where `owner_id` matches; then everything a deleted `Drive` needs: its `Resource` rows, their `Share`/`ResourceTag` rows, and any `Share` rows referencing those drives |

#### Transitive summary

* `Drive` -> `Resource` -> (`Share`, `ResourceTag`), plus direct `Share` rows.
* `User` -> `GroupMembership`, `Preference`, `Drive` -> `Resource` -> (`Share`, `ResourceTag`).
* `Group` -> `GroupMembership`.
* `Resource` -> `Share`, `ResourceTag`.
* `Tag` -> `ResourceTag`.
* Everything else has no dependents.

Strict-FK deletion order is leaf-first: `Share` / `ResourceTag` / `GroupMembership` / `Preference`, then `Resource` / `Drive` / `Group` / `Tag`, then `User`.

Existing helpers:

* `prepareDeleteDrive` covers Drive -> Resources / Shares / ResourceTags.
* `prepareDeleteGroup` covers Group -> GroupMemberships.
* `prepareDeleteResource` covers Resource -> Shares / ResourceTags.
* `prepareDeleteTag` covers Tag -> matching ResourceTags.
* `prepareDeleteUser` covers User -> GroupMemberships / Preferences / owned Drives (including the full Drive cascade).
* `prepareDestroyPermanentlyChildrenAssociatedRecords` recursively follows `has_many` associations, including User -> Preferences, and dedupes records reachable by multiple paths.

The `deleteUser`, `deleteResource`, `deleteGroup`, `deleteDrive`, tag-prune, and resource/user/drive prune paths (including local trash removals) now batch through these helpers.
