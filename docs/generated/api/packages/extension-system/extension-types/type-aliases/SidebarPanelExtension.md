[plaat-fm](../../../../README.md) / [packages/extension-system/extension-types](../README.md) / SidebarPanelExtension

# Type Alias: SidebarPanelExtension

```ts
type SidebarPanelExtension = ExtensionBase & object;
```

Defined in: [packages/extension-system/extension-types.ts:104](https://github.com/fork-handel/go-mruby-pure/blob/main/packages/extension-system/extension-types.ts#L104)

A panel in the right-hand sidebar.

## Type Declaration

### type

```ts
type: "sidebarPanel";
```

### panel

```ts
panel: object;
```

#### panel.name

```ts
name: string;
```

#### panel.label

```ts
label: () => string;
```

##### Returns

`string`

#### panel.icon?

```ts
optional icon?: IconName;
```

#### panel.isVisible?

```ts
optional isVisible?: Rule;
```

Panels declare whether they apply to the current selection.

#### panel.isRoot?

```ts
optional isRoot?: (context) => boolean;
```

##### Parameters

###### context

`unknown`

##### Returns

`boolean`

#### panel.component

```ts
component: ComponentType<any>;
```
