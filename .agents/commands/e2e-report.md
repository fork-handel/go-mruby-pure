---
description: Report the current state of the web e2e tests.
---

Produce a short report from the Pepperoni MCP. This is not a debugging task.

Do exactly this:

1. Call Pepperoni MCP `get_state` with `{}`.
2. Call Pepperoni MCP `get_failures` with `{}`.
3. Write the report.

Only these two MCP calls are allowed. Do NOT:

- run tests or call any other Pepperoni MCP tool
- load the e2e-testing skill
- inspect the browser, server, logs, files, feature files, or step definitions
- edit anything
- run any shell command, except: if the Pepperoni MCP is unreachable, run `./bin/dev-e2e-web` once and wait for `127.0.0.1:8788`, then make the two calls.

Report using only those two responses:

- Total tests: `testsCount`
- Missing steps: `summary.undefined` (if `run.status` is `idle`, say `unknown (no recorded run)`)
- Failing: `count` from `get_failures`, with one line per failure (test name + error); or `none`
- Next steps: at most 2 short bullets (if there is no recorded run: "Run the e2e suite to produce results")

Keep it under 10 lines and stop.
