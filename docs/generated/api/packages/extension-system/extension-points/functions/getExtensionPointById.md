[plaat-fm](../../../../README.md) / [packages/extension-system/extension-points](../README.md) / getExtensionPointById

# Function: getExtensionPointById()

```ts
function getExtensionPointById(id): 
  | ExtensionPoint<
  | "appMenuItem"
  | "search"
  | "vault"
  | "menuItem"
  | "customComponent"
  | "sidebarNav"
  | "folderView"
  | "sidebarPanel"
  | "accountExtension"
  | "resourceIndicator"
  | "copilotTool">
  | undefined;
```

Defined in: [packages/extension-system/extension-points.ts:181](https://github.com/fork-handel/go-mruby-pure/blob/main/packages/extension-system/extension-points.ts#L181)

## Parameters

### id

`string`

## Returns

  \| [`ExtensionPoint`](../../extension-types/type-aliases/ExtensionPoint.md)\<
  \| `"appMenuItem"`
  \| `"search"`
  \| `"vault"`
  \| `"menuItem"`
  \| `"customComponent"`
  \| `"sidebarNav"`
  \| `"folderView"`
  \| `"sidebarPanel"`
  \| `"accountExtension"`
  \| `"resourceIndicator"`
  \| `"copilotTool"`\>
  \| `undefined`
