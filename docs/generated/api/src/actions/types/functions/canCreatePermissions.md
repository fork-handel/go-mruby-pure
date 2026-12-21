[plaat-fm](../../../../README.md) / [src/actions/types](../README.md) / canCreatePermissions

# Function: canCreatePermissions()

```ts
function canCreatePermissions(permissions?): boolean;
```

Defined in: [src/actions/types.ts:80](https://github.com/fork-handel/go-mruby-pure/blob/main/src/actions/types.ts#L80)

web-client's `canCreate()` on the open folder, read through the context:
the create-new entries are offered only where the folder is createable.
Absent letters (no folder resolved yet, or a view that publishes none) do
not hide creation — an unresolved folder must not blank the menu, and the
server still refuses a genuinely read-only one.

## Parameters

### permissions?

`string`

## Returns

`boolean`
