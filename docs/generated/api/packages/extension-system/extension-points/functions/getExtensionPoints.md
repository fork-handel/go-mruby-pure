[plaat-fm](../../../../README.md) / [packages/extension-system/extension-points](../README.md) / getExtensionPoints

# Function: getExtensionPoints()

```ts
function getExtensionPoints(options?): ExtensionPoint<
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
  | "copilotTool">[];
```

Defined in: [packages/extension-system/extension-points.ts:175](https://github.com/fork-handel/go-mruby-pure/blob/main/packages/extension-system/extension-points.ts#L175)

web's `getExtensionPoints`: the live list, which account/apps.tsx needs to enumerate preferences.

## Parameters

### options?

#### extensionType?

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
  \| `"copilotTool"`

## Returns

[`ExtensionPoint`](../../extension-types/type-aliases/ExtensionPoint.md)\<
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
  \| `"copilotTool"`\>[]
