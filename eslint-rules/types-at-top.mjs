// Types go at the top of the file, after the imports and before the code.
//
// AUTOFIXABLE: the declaration, with the comment above it, moves up under the
// imports. One move per pass, so ESLint reruns until the file is sorted.

const isType = (node) => {
  const n = node.type === "ExportNamedDeclaration" && node.declaration ? node.declaration : node;
  return n.type === "TSTypeAliasDeclaration" || n.type === "TSInterfaceDeclaration";
};

const isImport = (node) =>
  node.type === "ImportDeclaration" || node.type === "TSImportEqualsDeclaration";

export default {
  meta: {
    type: "layout",
    docs: { description: "declare types at the top of the file, after the imports" },
    fixable: "code",
    schema: [],
    messages: { moveUp: "Move this type up, above the code." },
  },

  create(context) {
    const source = context.sourceCode;

    /** The declaration's own start, counting the comment block above it. */
    const startOf = (node) => {
      const comments = source.getCommentsBefore(node);
      return (comments.length ? comments[0] : node).range[0];
    };

    return {
      Program(program) {
        const body = program.body;
        const imports = body.filter(isImport);
        const after = imports.length ? imports[imports.length - 1].range[1] : 0;

        let code = false;
        let moved = false;
        for (const node of body) {
          if (isImport(node)) continue;
          if (!isType(node)) {
            code = true;
            continue;
          }
          if (!code) continue;
          const start = startOf(node);
          if (moved) {
            context.report({ node, messageId: "moveUp" });
            continue;
          }
          moved = true;
          const text = source.getText().slice(start, node.range[1]);
          context.report({
            node,
            messageId: "moveUp",
            fix: (fixer) => [
              fixer.removeRange([start, node.range[1] + 1]),
              fixer.insertTextAfterRange([0, after], `\n\n${text}`),
            ],
          });
        }
      },
    };
  },
};
