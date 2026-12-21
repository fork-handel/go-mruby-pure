[plaat-fm](../../../../README.md) / [packages/extension-system/extension-points](../README.md) / getAppContext

# Function: getAppContext()

```ts
function getAppContext(serverUrl?): object;
```

Defined in: [packages/extension-system/extension-points.ts:195](https://github.com/fork-handel/go-mruby-pure/blob/main/packages/extension-system/extension-points.ts#L195)

## Parameters

### serverUrl?

`string`

## Returns

`object`

### navigation

```ts
navigation: RouteState;
```

### vault

```ts
vault: object;
```

#### vault.unlocked

```ts
unlocked: boolean;
```

#### vault.root

```ts
root: string | null;
```

### abilities

```ts
abilities: AbilitiesState;
```
