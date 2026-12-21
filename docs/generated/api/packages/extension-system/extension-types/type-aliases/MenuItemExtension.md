[plaat-fm](../../../../README.md) / [packages/extension-system/extension-types](../README.md) / MenuItemExtension

# Type Alias: MenuItemExtension

```ts
type MenuItemExtension = ExtensionBase & object;
```

Defined in: [packages/extension-system/extension-types.ts:38](https://github.com/fork-handel/go-mruby-pure/blob/main/packages/extension-system/extension-types.ts#L38)

A menu entry that carries out an action, named by its id (see src/init/actions.ts).

## Type Declaration

### type

```ts
type: "menuItem";
```

### action

```ts
action: string;
```

The id of the action this entry carries out, e.g. "file.rename".

### label

```ts
label: string;
```

### icon?

```ts
optional icon?: IconName;
```

### priority?

```ts
optional priority?: number;
```

Lower sorts first.

### category?

```ts
optional category?: "primary" | "secondary" | "tertiary" | "quaternary";
```

"primary" entries are grouped under one "Open with…" flyout instead of listed inline.

### destructive?

```ts
optional destructive?: boolean;
```

Renders in the destructive style wherever the entry is shown.

### shortcut?

```ts
optional shortcut?: string;
```

Shown at the row's end.

### img?

```ts
optional img?: string;
```

A URL rather than a named icon.

### disabledTooltip?

```ts
optional disabledTooltip?: string;
```

Shown instead of the label's tooltip when the entry is unavailable.

### isEnabled?

```ts
optional isEnabled?: Rule;
```

When the entry is offered for the current selection.

### args?

```ts
optional args?: unknown[];
```

Passed to the command after the server URL. A string of the form `{a.b}` is read from the
selection's context (the paths `isEnabled` reads); other text around it is kept.
