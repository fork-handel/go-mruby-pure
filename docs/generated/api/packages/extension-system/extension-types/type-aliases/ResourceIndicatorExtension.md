[plaat-fm](../../../../README.md) / [packages/extension-system/extension-types](../README.md) / ResourceIndicatorExtension

# Type Alias: ResourceIndicatorExtension

```ts
type ResourceIndicatorExtension = ExtensionBase & object;
```

Defined in: [packages/extension-system/extension-types.ts:123](https://github.com/fork-handel/go-mruby-pure/blob/main/packages/extension-system/extension-types.ts#L123)

A badge on a resource row.

## Type Declaration

### type

```ts
type: "resourceIndicator";
```

### indicator

```ts
indicator: object;
```

#### indicator.id

```ts
id: string;
```

#### indicator.label

```ts
label: () => string;
```

##### Returns

`string`

#### indicator.icon?

```ts
optional icon?: IconName;
```

#### indicator.isVisible?

```ts
optional isVisible?: Rule;
```

#### indicator.onPress?

```ts
optional onPress?: (resource) => void;
```

##### Parameters

###### resource

`unknown`

##### Returns

`void`
