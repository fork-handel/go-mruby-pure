// Break long named-import/export lists onto one line per specifier.
//
// AUTOFIXABLE: a `{ ... }` clause is split when it has more specifiers than
// `maxSpecifiers` or the statement is longer than `maxLen`. Clauses containing
// comments are left alone so the fixer can't eat them.

const DEFAULTS = { maxSpecifiers: 3, maxLen: 100 };

export default {
  meta: {
    type: "layout",
    docs: { description: "put long named import/export lists on multiple lines" },
    fixable: "whitespace",
    schema: [
      {
        type: "object",
        properties: {
          maxSpecifiers: { type: "integer", minimum: 1 },
          maxLen: { type: "integer", minimum: 20 },
        },
        additionalProperties: false,
      },
    ],
    messages: { multiline: "Put each of these {{count}} specifiers on its own line." },
  },

  create(context) {
    const { maxSpecifiers, maxLen } = { ...DEFAULTS, ...context.options[0] };
    const source = context.sourceCode;

    const check = (node) => {
      const named = (node.specifiers ?? []).filter(
        (s) => s.type === "ImportSpecifier" || s.type === "ExportSpecifier",
      );
      if (named.length < 2) return;

      const open = source.getTokenBefore(named[0], (t) => t.value === "{");
      const close = source.getTokenAfter(named[named.length - 1], (t) => t.value === "}");
      if (!open || !close) return;

      const text = source.getText(node);
      if (named.length <= maxSpecifiers && text.length <= maxLen) return;
      if (open.loc.start.line !== close.loc.end.line) return;
      if (source.getCommentsInside(node).length) return;

      const indent = " ".repeat(node.loc.start.column);
      const body = named.map((s) => `${indent}  ${source.getText(s)},`).join("\n");

      context.report({
        node,
        messageId: "multiline",
        data: { count: named.length },
        fix: (fixer) =>
          fixer.replaceTextRange([open.range[0], close.range[1]], `{\n${body}\n${indent}}`),
      });
    };

    return { ImportDeclaration: check, ExportNamedDeclaration: check };
  },
};
