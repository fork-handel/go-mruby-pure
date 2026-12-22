// Queries read; they never write.
//
// `packages/core/queries/` is the read doorway to the database: plain fetches and RxJS
// observables over records. An action call from a query inverts the layering
// (actions orchestrate queries, not the other way round) and can hide a write
// inside something the UI treats as a subscription. Operators are the write
// side of the database for the same reason (specs/01, AGENTS.md).

const FORBIDDEN = [
  /^@\/?actions(?:\/|$)/,
  /^@\/?commands(?:\/|$)/,
  /^@\/?database\/operator(?:\/|$)/,
];

export default {
  meta: {
    type: "problem",
    docs: { description: "queries read data, they do not call actions or write operators" },
    schema: [],
    messages: {
      readOnly: "`packages/core/queries/` is read-only: `{{source}}` belongs in an action or a component, not a query.",
    },
  },

  create(context) {
    const filename = String(context.filename ?? context.getFilename()).replaceAll("\\", "/");
    if (!filename.includes("packages/core/queries/") || /\.(test|spec)\.[cm]?[jt]sx?$/.test(filename)) return {};

    return {
      ImportDeclaration(node) {
        if (node.importKind === "type") return;
        const source = node.source.value;
        if (typeof source !== "string") return;
        if (FORBIDDEN.some((pattern) => pattern.test(source))) {
          context.report({ node, messageId: "readOnly", data: { source } });
        }
      },
    };
  },
};
