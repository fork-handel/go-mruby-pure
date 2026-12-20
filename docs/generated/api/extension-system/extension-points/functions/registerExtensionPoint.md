[plaat-fm](../../../README.md) / [extension-system/extension-points](../README.md) / registerExtensionPoint

# Function: registerExtensionPoint()

```ts
function registerExtensionPoint(point): void;
```

Defined in: [extension-system/extension-points.ts:170](https://github.com/fork-handel/go-mruby-pure/blob/main/src/extension-system/extension-points.ts#L170)

Points are data: registering an id again replaces it.

## Parameters

### point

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
  \| `"copilotTool"`\>

## Returns

`void`
