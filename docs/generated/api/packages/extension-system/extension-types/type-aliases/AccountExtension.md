[plaat-fm](../../../../README.md) / [packages/extension-system/extension-types](../README.md) / AccountExtension

# Type Alias: AccountExtension

```ts
type AccountExtension = ExtensionBase & object;
```

Defined in: [packages/extension-system/extension-types.ts:108](https://github.com/fork-handel/go-mruby-pure/blob/main/packages/extension-system/extension-types.ts#L108)

A section in the account preferences page.

## Type Declaration

### type

```ts
type: "accountExtension";
```

### label

```ts
label: () => string;
```

#### Returns

`string`

### icon?

```ts
optional icon?: IconName;
```

### component

```ts
component: ComponentType;
```
