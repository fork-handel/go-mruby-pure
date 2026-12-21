[plaat-fm](../../../../README.md) / [src/actions/types](../README.md) / ActionContext

# Type Alias: ActionContext

```ts
type ActionContext = object;
```

Defined in: [src/actions/types.ts:6](https://github.com/fork-handel/go-mruby-pure/blob/main/src/actions/types.ts#L6)

Everything an action needs, passed in rather than pulled from hooks.

## Properties

### serverUrl

```ts
serverUrl: string;
```

Defined in: [src/actions/types.ts:8](https://github.com/fork-handel/go-mruby-pure/blob/main/src/actions/types.ts#L8)

The server the action targets, so server-scoped stores are read by key.

***

### driveId

```ts
driveId: string;
```

Defined in: [src/actions/types.ts:9](https://github.com/fork-handel/go-mruby-pure/blob/main/src/actions/types.ts#L9)

***

### path

```ts
path: string;
```

Defined in: [src/actions/types.ts:11](https://github.com/fork-handel/go-mruby-pure/blob/main/src/actions/types.ts#L11)

The folder currently open.

***

### folderPermissions?

```ts
optional folderPermissions?: string;
```

Defined in: [src/actions/types.ts:17](https://github.com/fork-handel/go-mruby-pure/blob/main/src/actions/types.ts#L17)

DAV permission letters of the folder currently open, when the view
resolved one. The create/upload menu gates on these: upstream's
`currentFolder.canCreate()` (`useFileActionsCreateNewFolder`).

***

### resources

```ts
resources: Resource[];
```

Defined in: [src/actions/types.ts:18](https://github.com/fork-handel/go-mruby-pure/blob/main/src/actions/types.ts#L18)

***

### drive?

```ts
optional drive?: Drive;
```

Defined in: [src/actions/types.ts:20](https://github.com/fork-handel/go-mruby-pure/blob/main/src/actions/types.ts#L20)

Optional: the drive/space this action targets (used by space admin actions).

***

### navigate

```ts
navigate: (href) => void;
```

Defined in: [src/actions/types.ts:21](https://github.com/fork-handel/go-mruby-pure/blob/main/src/actions/types.ts#L21)

#### Parameters

##### href

`string`

#### Returns

`void`

***

### prompt

```ts
prompt: (title, initial?) => Promise<string | null>;
```

Defined in: [src/actions/types.ts:23](https://github.com/fork-handel/go-mruby-pure/blob/main/src/actions/types.ts#L23)

Supplied by the UI so actions stay free of components. Resolves null on cancel.

#### Parameters

##### title

`string`

##### initial?

`string`

#### Returns

`Promise`\<`string` \| `null`\>

***

### confirm

```ts
confirm: (title) => Promise<boolean>;
```

Defined in: [src/actions/types.ts:24](https://github.com/fork-handel/go-mruby-pure/blob/main/src/actions/types.ts#L24)

#### Parameters

##### title

`string`

#### Returns

`Promise`\<`boolean`\>
