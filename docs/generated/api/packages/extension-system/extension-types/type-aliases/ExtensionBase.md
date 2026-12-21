[plaat-fm](../../../../README.md) / [packages/extension-system/extension-types](../README.md) / ExtensionBase

# Type Alias: ExtensionBase

```ts
type ExtensionBase = object;
```

Defined in: [packages/extension-system/extension-types.ts:11](https://github.com/fork-handel/go-mruby-pure/blob/main/packages/extension-system/extension-types.ts#L11)

## Properties

### id

```ts
id: string;
```

Defined in: [packages/extension-system/extension-types.ts:12](https://github.com/fork-handel/go-mruby-pure/blob/main/packages/extension-system/extension-types.ts#L12)

***

### extensionPointIds

```ts
extensionPointIds: string[];
```

Defined in: [packages/extension-system/extension-types.ts:14](https://github.com/fork-handel/go-mruby-pure/blob/main/packages/extension-system/extension-types.ts#L14)

The points this extension fills. Every extension names at least one.

***

### isVisible?

```ts
optional isVisible?: Rule;
```

Defined in: [packages/extension-system/extension-types.ts:16](https://github.com/fork-handel/go-mruby-pure/blob/main/packages/extension-system/extension-types.ts#L16)

When this extension applies. No rule means always.

***

### userPreference?

```ts
optional userPreference?: object;
```

Defined in: [packages/extension-system/extension-types.ts:18](https://github.com/fork-handel/go-mruby-pure/blob/main/packages/extension-system/extension-types.ts#L18)

Set when this extension is one of the choices for an extension point's `userPreference`.

#### optionLabel

```ts
optionLabel: string;
```
