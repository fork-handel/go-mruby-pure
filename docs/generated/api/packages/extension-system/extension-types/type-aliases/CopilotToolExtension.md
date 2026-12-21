[plaat-fm](../../../../README.md) / [packages/extension-system/extension-types](../README.md) / CopilotToolExtension

# Type Alias: CopilotToolExtension

```ts
type CopilotToolExtension = ExtensionBase & object;
```

Defined in: [packages/extension-system/extension-types.ts:166](https://github.com/fork-handel/go-mruby-pure/blob/main/packages/extension-system/extension-types.ts#L166)

A tool the copilot agent can call.

## Type Declaration

### type

```ts
type: "copilotTool";
```

### name

```ts
name: string;
```

### description

```ts
description: string;
```

### parameters?

```ts
optional parameters?: Record<string, unknown>;
```

### handler

```ts
handler: (args) => Promise<string> | string;
```

#### Parameters

##### args

`Record`\<`string`, `unknown`\>

#### Returns

`Promise`\<`string`\> \| `string`

### availableWhere

```ts
availableWhere: string;
```

### isAvailable?

```ts
optional isAvailable?: () => boolean;
```

#### Returns

`boolean`
