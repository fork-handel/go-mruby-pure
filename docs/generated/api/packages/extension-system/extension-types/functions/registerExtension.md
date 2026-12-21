[plaat-fm](../../../../README.md) / [packages/extension-system/extension-types](../README.md) / registerExtension

# Function: registerExtension()

```ts
function registerExtension(...e): () => void;
```

Defined in: [packages/extension-system/extension-types.ts:191](https://github.com/fork-handel/go-mruby-pure/blob/main/packages/extension-system/extension-types.ts#L191)

Register extensions. Re-registering the same id replaces it, so this survives Fast Refresh.

## Parameters

### e

...[`Extension`](../type-aliases/Extension.md)[]

## Returns

() => `void`
