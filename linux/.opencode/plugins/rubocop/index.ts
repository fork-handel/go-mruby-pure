import { execFile } from "node:child_process"
import { promisify } from "node:util"
import { Plugin } from "@opencode/plugin"

const exec = promisify(execFile)

export default Plugin.define({
  id: "rubocop-on-stop",

  setup(ctx) {
    const controller = new AbortController()

    void (async () => {
      for await (const event of ctx.event.subscribe({
        types: ["session.idle"], // Equivalent to Claude's Stop hook
        signal: controller.signal,
      })) {
        try {
          const { stdout, stderr } = await exec(
            "nix",
            ["develop", "--command", "bin/rubocop", "-A"],
            {
              cwd: ctx.location.directory,
              signal: controller.signal,
            },
          )

          if (stdout) console.log(stdout)
          if (stderr) console.error(stderr)
        } catch (error) {
          if (controller.signal.aborted) return

          const details =
            error instanceof Error ? error.message : String(error)

          // Approximates Claude's `exit 2`: return the failure to the agent
          // so it can fix the remaining offenses instead of stopping.
          await ctx.session.prompt({
            sessionID: event.data.sessionID,
            text: `RuboCop failed. Fix the remaining offenses.\n\n${details}`,
          })
        }
      }
    })().catch((error) => {
      if (!controller.signal.aborted) {
        console.error("RuboCop plugin failed:", error)
      }
    })

    return () => controller.abort()
  },
})
