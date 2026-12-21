[plaat-fm](../../../../README.md) / [packages/extension-system/extension-points](../README.md) / registerExtensionPoint

# Function: registerExtensionPoint()

```ts
function registerExtensionPoint(point): void;
```

Defined in: [packages/extension-system/extension-points.ts:168](https://github.com/fork-handel/go-mruby-pure/blob/main/packages/extension-system/extension-points.ts#L168)

Points are data: registering an id again replaces it.

## Parameters

### point

[`ExtensionPoint`](../../extension-types/type-aliases/ExtensionPoint.md)\<
  \| `"appMenuItem"`
  \| `"search"`
  \| `"vault"`
  \| `"customComponent"`
  \| `"sidebarNav"`
  \| `"folderView"`
  \| `"sidebarPanel"`
  \| `"accountExtension"`
  \| `"resourceIndicator"`
  \| `"copilotTool"`\>

## Returns

`void`
