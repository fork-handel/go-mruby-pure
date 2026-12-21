[plaat-fm](../../../../README.md) / [packages/extension-system/extension-types](../README.md) / SidebarNavExtension

# Type Alias: SidebarNavExtension

```ts
type SidebarNavExtension = ExtensionBase & object;
```

Defined in: [packages/extension-system/extension-types.ts:75](https://github.com/fork-handel/go-mruby-pure/blob/main/packages/extension-system/extension-types.ts#L75)

An entry in an app's sidebar navigation.

## Type Declaration

### type

```ts
type: "sidebarNav";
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

### href

```ts
href: string;
```

### activeFor?

```ts
optional activeFor?: string[];
```

Extra path prefixes that also mark this item active.

### priority?

```ts
optional priority?: number;
```

### onPress?

```ts
optional onPress?: () => void;
```

A regular app's entry carries its own press: RegularApp binds it to that
app's activate(), so the app switches its view and the host does not
route (which would reload the frame). `href` stays for active state
and for a deep link into the view.

#### Returns

`void`
