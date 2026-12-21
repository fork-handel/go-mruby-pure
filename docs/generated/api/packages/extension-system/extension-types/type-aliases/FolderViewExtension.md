[plaat-fm](../../../../README.md) / [packages/extension-system/extension-types](../README.md) / FolderViewExtension

# Type Alias: FolderViewExtension

```ts
type FolderViewExtension = ExtensionBase & object;
```

Defined in: [packages/extension-system/extension-types.ts:98](https://github.com/fork-handel/go-mruby-pure/blob/main/packages/extension-system/extension-types.ts#L98)

A way of rendering a folder's contents.

## Type Declaration

### type

```ts
type: "folderView";
```

### folderView

```ts
folderView: object;
```

#### folderView.name

```ts
name: string;
```

#### folderView.label

```ts
label: string;
```

#### folderView.icon?

```ts
optional icon?: IconName;
```

#### folderView.component

```ts
component: ComponentType<any>;
```
