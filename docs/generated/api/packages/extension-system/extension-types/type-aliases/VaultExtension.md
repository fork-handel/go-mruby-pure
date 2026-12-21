[plaat-fm](../../../../README.md) / [packages/extension-system/extension-types](../README.md) / VaultExtension

# Type Alias: VaultExtension

```ts
type VaultExtension = ExtensionBase & object;
```

Defined in: [packages/extension-system/extension-types.ts:149](https://github.com/fork-handel/go-mruby-pure/blob/main/packages/extension-system/extension-types.ts#L149)

A folder-encryption engine.

## Type Declaration

### type

```ts
type: "vault";
```

### vault

```ts
vault: object;
```

#### vault.id

```ts
id: string;
```

#### vault.displayName

```ts
displayName: string;
```

#### vault.vaultRoot

```ts
vaultRoot: string;
```

#### vault.encryptPath

```ts
encryptPath: (path) => Promise<string>;
```

##### Parameters

###### path

`string`

##### Returns

`Promise`\<`string`\>

#### vault.decryptPath

```ts
decryptPath: (path) => Promise<string>;
```

##### Parameters

###### path

`string`

##### Returns

`Promise`\<`string`\>
