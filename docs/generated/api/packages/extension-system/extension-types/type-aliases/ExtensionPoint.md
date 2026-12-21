[plaat-fm](../../../../README.md) / [packages/extension-system/extension-types](../README.md) / ExtensionPoint

# Type Alias: ExtensionPoint\<T\>

```ts
type ExtensionPoint<T> = object;
```

Defined in: [packages/extension-system/extension-types.ts:187](https://github.com/fork-handel/go-mruby-pure/blob/main/packages/extension-system/extension-types.ts#L187)

The (id, extensionType) pair a component exposes as a slot.

## Type Parameters

### T

`T` *extends* [`ExtensionType`](ExtensionType.md)

## Properties

### id

```ts
id: string;
```

Defined in: [packages/extension-system/extension-types.ts:188](https://github.com/fork-handel/go-mruby-pure/blob/main/packages/extension-system/extension-types.ts#L188)

***

### extensionType

```ts
extensionType: T;
```

Defined in: [packages/extension-system/extension-types.ts:189](https://github.com/fork-handel/go-mruby-pure/blob/main/packages/extension-system/extension-types.ts#L189)

***

### multiple?

```ts
optional multiple?: boolean;
```

Defined in: [packages/extension-system/extension-types.ts:191](https://github.com/fork-handel/go-mruby-pure/blob/main/packages/extension-system/extension-types.ts#L191)

False when the point renders at most one extension (e.g. the FAB).

***

### userPreference?

```ts
optional userPreference?: object;
```

Defined in: [packages/extension-system/extension-types.ts:197](https://github.com/fork-handel/go-mruby-pure/blob/main/packages/extension-system/extension-types.ts#L197)

Set when the user can pick a default (or, with `multiple`, several)
among the extensions registered here — account/apps.tsx lists every
extension point with this set and renders an ExtensionPreference for it.

#### label

```ts
label: string;
```

#### description?

```ts
optional description?: string;
```
