---
name: e2e-testing
description: Debug plaat.fm's e2e (cucumber) tests with the Pepperoni and chrome-devtools MCPs.
---

# e2e testing

## Rules

- Do NOT run Cucumber tests unless the user explicitly asks you to.
- When the user says to check the latest error: inspect the failure and suggest a fix.
- Do NOT implement the fix unless the user explicitly asks you to.
- The user reruns the suite; this is an iterative loop of check → diagnose → suggest.

## Platform

`E2E_PLATFORM` selects `web` (default, set in `flake.nix`), `android`, or `ios`. Each platform has its own Cucumber config, `test/e2e/<platform>/cucumber.json`, which loads that platform's `api.ts` interface plus the shared features/steps. Pepperoni opens `test/e2e/<E2E_PLATFORM>`. Change the default in `flake.nix` or override with `E2E_PLATFORM=android ./bin/dev-e2e-web`; restart the stack after changing it.

- `web`: `./bin/dev-e2e-web` starts the dev browser.
- `android`: `test/e2e/android/device.sh start|stop`, `test/e2e/android/build.sh [debug|release]` (device lifecycle uses `simulator.nix`).
- `ios`: `test/e2e/ios/device.sh start|stop`, `test/e2e/ios/build.sh [debug|release]` (device lifecycle uses `simulator.nix`).

## Start the suite

```sh
./bin/dev-server    # server stack in docker compose
./bin/dev-e2e-web   # pnpm install + PM2: metro, browser, pepperoni
```

PM2 uses the project-local `./.pm2`:

```sh
PM2_HOME="$PWD/.pm2" pm2 logs
PM2_HOME="$PWD/.pm2" pm2 restart metro|browser|pepperoni
```

- App (Metro): `http://localhost:8081`
- Server: `https://localhost:18000`
- Dev browser: CDP `http://127.0.0.1:9222` (chrome-devtools MCP)
- Pepperoni: MCP `http://127.0.0.1:8788/mcp`

## Debugging loop

1. Pepperoni `get_state`, then `get_failures`.
2. `get_test` with the failing test's `key` to see steps, definitions, results, and errors. Use `list_tests` to find tests.
3. Use chrome-devtools MCP on the dev browser to reproduce the failing scenario: navigate, read the DOM/accessibility tree, screenshot, inspect console/network, evaluate JS.
4. Read the feature, step definitions, and app code with `open_file` / `open_definition`.
5. Report the cause and suggest a concrete fix. Do not edit or rerun unless asked.

## MCPs

**Pepperoni** (test state and results):

- `get_state` — catalogue/run state and counts (including `undefined`).
- `get_failures` — failed/undefined/ambiguous tests with failing steps and errors.
- `get_test` — one test by `key` (`uri:line`), or `uri` + `line`.
- `list_tests` — filter by `path`, `tag`, `name`, `status`.
- `open_file` / `open_definition` — open a file or step definition in the editor.
- `run_tests`, `wait_for_run`, `stop_tests` — only when the user explicitly asks.

**chrome-devtools** (`--browserUrl=http://127.0.0.1:9222`): drive and inspect the dev browser.
