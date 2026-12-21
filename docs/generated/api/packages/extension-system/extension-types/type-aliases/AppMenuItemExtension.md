[plaat-fm](../../../../README.md) / [packages/extension-system/extension-types](../README.md) / AppMenuItemExtension

# Type Alias: AppMenuItemExtension

```ts
type AppMenuItemExtension = ExtensionBase & object;
```

Defined in: [packages/extension-system/extension-types.ts:20](https://github.com/fork-handel/go-mruby-pure/blob/main/packages/extension-system/extension-types.ts#L20)

A menu entry in the applications menu.

## Type Declaration

### type

```ts
type: "appMenuItem";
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

### color?

```ts
optional color?: string;
```

### section?

```ts
optional section?: "apps" | "settings";
```

Which half of the menu this sits in. The apps come first, then a
separator, then the entries that configure the client rather than being
somewhere to work. Unset means an app.

### priority?

```ts
optional priority?: number;
```

### href?

```ts
optional href?: string;
```

### url?

```ts
optional url?: string;
```

### onPress?

```ts
optional onPress?: () => void;
```

#### Returns

`void`

### action?

```ts
optional action?: string;
```

The id of the action this entry carries out, e.g. "file.rename" (see src/init/actions.ts).
