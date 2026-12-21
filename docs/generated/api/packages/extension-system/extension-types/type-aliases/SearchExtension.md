[plaat-fm](../../../../README.md) / [packages/extension-system/extension-types](../README.md) / SearchExtension

# Type Alias: SearchExtension

```ts
type SearchExtension = ExtensionBase & object;
```

Defined in: [packages/extension-system/extension-types.ts:104](https://github.com/fork-handel/go-mruby-pure/blob/main/packages/extension-system/extension-types.ts#L104)

A search backend.

## Type Declaration

### type

```ts
type: "search";
```

### searchProvider

```ts
searchProvider: object;
```

#### searchProvider.id

```ts
id: string;
```

#### searchProvider.displayName

```ts
displayName: string;
```

#### searchProvider.available

```ts
available: boolean;
```

#### searchProvider.search

```ts
search: (term, limit?, signal?) => Promise<unknown>;
```

##### Parameters

###### term

`string`

###### limit?

`number`

###### signal?

`AbortSignal`

##### Returns

`Promise`\<`unknown`\>
