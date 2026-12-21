[plaat-fm](../../../../README.md) / [src/actions/types](../README.md) / ActionCategory

# Type Alias: ActionCategory

```ts
type ActionCategory = "primary" | "secondary" | "tertiary" | "quaternary";
```

Defined in: [src/actions/types.ts:34](https://github.com/fork-handel/go-mruby-pure/blob/main/src/actions/types.ts#L34)

Vue's ActionCategory (web-pkg's composables/actions/types.ts). Only
'primary' means anything here: ContextActionMenu.vue groups an action's
'primary'-category siblings under one "Open with..." flyout
(ContextActions.vue's menuItemsPrimary/menuItemsPrimaryDrop) instead of
listing them inline — see ContextActions.tsx.
