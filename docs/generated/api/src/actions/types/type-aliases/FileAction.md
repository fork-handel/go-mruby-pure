[plaat-fm](../../../../README.md) / [src/actions/types](../README.md) / FileAction

# Type Alias: FileAction

```ts
type FileAction = object;
```

Defined in: [src/actions/types.ts:36](https://github.com/fork-handel/go-mruby-pure/blob/main/src/actions/types.ts#L36)

## Properties

### id

```ts
id: string;
```

Defined in: [src/actions/types.ts:37](https://github.com/fork-handel/go-mruby-pure/blob/main/src/actions/types.ts#L37)

***

### label

```ts
label: string;
```

Defined in: [src/actions/types.ts:38](https://github.com/fork-handel/go-mruby-pure/blob/main/src/actions/types.ts#L38)

***

### icon?

```ts
optional icon?: IconName;
```

Defined in: [src/actions/types.ts:39](https://github.com/fork-handel/go-mruby-pure/blob/main/src/actions/types.ts#L39)

***

### priority?

```ts
optional priority?: number;
```

Defined in: [src/actions/types.ts:41](https://github.com/fork-handel/go-mruby-pure/blob/main/src/actions/types.ts#L41)

Lower sorts first.

***

### category?

```ts
optional category?: ActionCategory;
```

Defined in: [src/actions/types.ts:42](https://github.com/fork-handel/go-mruby-pure/blob/main/src/actions/types.ts#L42)

***

### destructive?

```ts
optional destructive?: boolean;
```

Defined in: [src/actions/types.ts:44](https://github.com/fork-handel/go-mruby-pure/blob/main/src/actions/types.ts#L44)

Renders in the destructive style wherever the action is shown.

***

### shortcut?

```ts
optional shortcut?: string;
```

Defined in: [src/actions/types.ts:46](https://github.com/fork-handel/go-mruby-pure/blob/main/src/actions/types.ts#L46)

ActionMenuItem.vue's `action.shortcut`, shown at the row's end.

***

### img?

```ts
optional img?: string;
```

Defined in: [src/actions/types.ts:48](https://github.com/fork-handel/go-mruby-pure/blob/main/src/actions/types.ts#L48)

A URL rather than a named icon — ActionMenuItem.vue's `action.img`.

***

### disabledTooltip?

```ts
optional disabledTooltip?: (ctx) => string;
```

Defined in: [src/actions/types.ts:50](https://github.com/fork-handel/go-mruby-pure/blob/main/src/actions/types.ts#L50)

Shown instead of the label's tooltip when the action is unavailable.

#### Parameters

##### ctx

[`ActionContext`](ActionContext.md)

#### Returns

`string`

***

### isEnabled

```ts
isEnabled: (ctx) => boolean;
```

Defined in: [src/actions/types.ts:51](https://github.com/fork-handel/go-mruby-pure/blob/main/src/actions/types.ts#L51)

#### Parameters

##### ctx

[`ActionContext`](ActionContext.md)

#### Returns

`boolean`

***

### run

```ts
run: (ctx) => Promise<void> | void;
```

Defined in: [src/actions/types.ts:52](https://github.com/fork-handel/go-mruby-pure/blob/main/src/actions/types.ts#L52)

#### Parameters

##### ctx

[`ActionContext`](ActionContext.md)

#### Returns

`Promise`\<`void`\> \| `void`
