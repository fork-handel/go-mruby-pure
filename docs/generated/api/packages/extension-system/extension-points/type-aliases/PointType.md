[plaat-fm](../../../../README.md) / [packages/extension-system/extension-points](../README.md) / PointType

# Type Alias: PointType\<I\>

```ts
type PointType<I> = Extract<typeof POINTS[number], {
  id: I;
}>["extensionType"];
```

Defined in: [packages/extension-system/extension-points.ts:55](https://github.com/fork-handel/go-mruby-pure/blob/main/packages/extension-system/extension-points.ts#L55)

What a point with this id takes.

## Type Parameters

### I

`I` *extends* [`PointId`](PointId.md)
