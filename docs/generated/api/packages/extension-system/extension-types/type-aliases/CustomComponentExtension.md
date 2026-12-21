[plaat-fm](../../../../README.md) / [packages/extension-system/extension-types](../README.md) / CustomComponentExtension

# Type Alias: CustomComponentExtension

```ts
type CustomComponentExtension = ExtensionBase & object;
```

Defined in: [packages/extension-system/extension-types.ts:40](https://github.com/fork-handel/go-mruby-pure/blob/main/packages/extension-system/extension-types.ts#L40)

Arbitrary UI injected into a slot.

## Type Declaration

### type

```ts
type: "customComponent";
```

### render

```ts
render: ComponentType;
```

### node?

```ts
optional node?: Node;
```

The same UI as data, for a host that does not render React -- the GTK
shell draws real widgets from this and `render` never runs there. Only a
contributed extension has one; a compiled-in component does not.

### dispatch?

```ts
optional dispatch?: Dispatch;
```

What an action in `node` does. Set with it.
