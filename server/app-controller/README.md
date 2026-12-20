# golang-app

```sh
# enter the dev shell (has go/gopls/etc.)
nix develop

# download modules into the module cache
go mod download

# compile-check all packages (there's no main package yet, so this produces no binary)
go build ./...
```

Or without entering the shell:

```sh
nix develop --command go mod download
nix develop --command go build ./...
```
