// One writer for the GTK shell session.
//
// The shell's MCP gateway reads `globalThis.__plaatSession`, and the payload
// keys are a contract with `linux/`. `packages/core/managers/shell_bridge.ts` is the only
// place allowed to touch it (specs/02 acceptance: `rg "__plaatSession" src`);
// anything else publishing a session can leave the shell with a stale bearer
// after logout or an account switch. Call `publishSession(serverUrl)` instead.

const ALLOWED = "packages/core/managers/shell_bridge.ts";
const NAME = "__plaatSession";

export default {
  meta: {
    type: "problem",
    docs: { description: "only shell_bridge.ts may write the GTK shell session" },
    schema: [],
    messages: {
      singleWriter: `\`${NAME}\` has one writer. Call \`publishSession(serverUrl)\` from \`@managers/shell_bridge\` instead.`,
    },
  },

  create(context) {
    const filename = String(context.filename ?? context.getFilename()).replaceAll("\\", "/");
    if (filename === ALLOWED || filename.endsWith(`/${ALLOWED}`) || /\.(test|spec)\.[cm]?[jt]sx?$/.test(filename)) return {};

    const report = (node) => context.report({ node, messageId: "singleWriter" });

    return {
      MemberExpression(node) {
        if (!node.computed && node.property.type === "Identifier" && node.property.name === NAME) {
          report(node.property);
        } else if (node.computed && node.property.type === "Literal" && node.property.value === NAME) {
          report(node.property);
        }
      },

      // A type/object declaration of the global is the other half of the same
      // coupling, so it is held to the same single file.
      TSPropertySignature(node) {
        const key = node.key;
        if (key.type === "Identifier" && key.name === NAME) report(key);
        if (key.type === "Literal" && key.value === NAME) report(key);
      },
    };
  },
};
