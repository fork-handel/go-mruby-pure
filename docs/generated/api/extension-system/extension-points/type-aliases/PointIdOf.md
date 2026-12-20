[plaat-fm](../../../README.md) / [extension-system/extension-points](../README.md) / PointIdOf

# Type Alias: PointIdOf\<T\>

```ts
type PointIdOf<T> = Extract<typeof POINTS[number], {
  extensionType: T;
}>["id"];
```

Defined in: [extension-system/extension-points.ts:54](https://github.com/fork-handel/go-mruby-pure/blob/main/src/extension-system/extension-points.ts#L54)

The ids of the points that take one kind of extension.

## Type Parameters

### T

`T` *extends* `ExtensionType`
