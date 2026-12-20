[plaat-fm](../../../README.md) / [extension-system/extension-points](../README.md) / getExtensionPoints

# Function: getExtensionPoints()

```ts
function getExtensionPoints(options?): ExtensionPoint<
  | "appMenuItem"
  | "customComponent"
  | "sidebarNav"
  | "action"
  | "folderView"
  | "sidebarPanel"
  | "search"
  | "accountExtension"
  | "resourceIndicator"
  | "vault"
  | "copilotTool">[];
```

Defined in: [extension-system/extension-points.ts:175](https://github.com/fork-handel/go-mruby-pure/blob/main/src/extension-system/extension-points.ts#L175)

web's `getExtensionPoints`: the live list, which account/apps.tsx needs to enumerate preferences.

## Parameters

### options?

#### extensionType?

  \| `"appMenuItem"`
  \| `"customComponent"`
  \| `"sidebarNav"`
  \| `"action"`
  \| `"folderView"`
  \| `"sidebarPanel"`
  \| `"search"`
  \| `"accountExtension"`
  \| `"resourceIndicator"`
  \| `"vault"`
  \| `"copilotTool"`

## Returns

`ExtensionPoint`\<
  \| `"appMenuItem"`
  \| `"customComponent"`
  \| `"sidebarNav"`
  \| `"action"`
  \| `"folderView"`
  \| `"sidebarPanel"`
  \| `"search"`
  \| `"accountExtension"`
  \| `"resourceIndicator"`
  \| `"vault"`
  \| `"copilotTool"`\>[]
