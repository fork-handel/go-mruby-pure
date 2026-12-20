[plaat-fm](../../../README.md) / [extension-system/extension-points](../README.md) / getExtensionPointById

# Function: getExtensionPointById()

```ts
function getExtensionPointById(id): 
  | ExtensionPoint<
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
  | "copilotTool">
  | undefined;
```

Defined in: [extension-system/extension-points.ts:181](https://github.com/fork-handel/go-mruby-pure/blob/main/src/extension-system/extension-points.ts#L181)

## Parameters

### id

`string`

## Returns

  \| `ExtensionPoint`\<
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
  \| `"copilotTool"`\>
  \| `undefined`
