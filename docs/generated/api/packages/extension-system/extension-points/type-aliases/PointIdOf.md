[plaat-fm](../../../../README.md) / [packages/extension-system/extension-points](../README.md) / PointIdOf

# Type Alias: PointIdOf\<T\>

```ts
type PointIdOf<T> = Extract<typeof POINTS[number], {
  extensionType: T;
}>["id"];
```

Defined in: [packages/extension-system/extension-points.ts:52](https://github.com/fork-handel/go-mruby-pure/blob/main/packages/extension-system/extension-points.ts#L52)

The ids of the points that take one kind of extension.

## Type Parameters

### T

`T` *extends* [`ExtensionType`](../../extension-types/type-aliases/ExtensionType.md)
