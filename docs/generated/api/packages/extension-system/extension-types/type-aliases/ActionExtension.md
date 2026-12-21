[plaat-fm](../../../../README.md) / [packages/extension-system/extension-types](../README.md) / ActionExtension

# Type Alias: ActionExtension

```ts
type ActionExtension = ExtensionBase & object;
```

Defined in: [packages/extension-system/extension-types.ts:73](https://github.com/fork-handel/go-mruby-pure/blob/main/packages/extension-system/extension-types.ts#L73)

A command, e.g. a context-menu entry. Hosts resolve these from the point
 rather than importing a catalogue -- see `useActionsAt`.

## Type Declaration

### type

```ts
type: "action";
```

### action

```ts
action: FileAction;
```
