// A run of one-line properties reads as a table, so its values line up. A
// blank line, a comment or a property that spans lines starts a new run.
//
// AUTOFIXABLE: only the spaces after the `:` change.

export default {
  meta: {
    type: "layout",
    docs: { description: "line up the values of a run of one-line properties" },
    fixable: "whitespace",
    schema: [],
    messages: { align: "Line this value up with the run above." },
  },

  create(context) {
    const source = context.sourceCode;

    const oneLine = (p) =>
      p.type === "Property" &&
      !p.computed &&
      !p.method &&
      !p.shorthand &&
      p.loc.start.line === p.loc.end.line;

    const follows = (previous, p) =>
      p.loc.start.line === previous.loc.end.line + 1 &&
      !source.getCommentsBefore(p).length;

    const align = (run) => {
      if (run.length < 2) return;
      const width = Math.max(...run.map((p) => p.key.range[1] - p.range[0]));
      for (const p of run) {
        const colon = source.getTokenAfter(p.key, (t) => t.value === ":");
        const gap = [colon.range[1], p.value.range[0]];
        const spaces = width - (p.key.range[1] - p.range[0]) + 1;
        if (gap[1] - gap[0] === spaces) continue;
        context.report({
          node: p,
          messageId: "align",
          fix: (fixer) => fixer.replaceTextRange(gap, " ".repeat(spaces)),
        });
      }
    };

    return {
      ObjectExpression(node) {
        let run = [];
        for (const p of node.properties) {
          if (!oneLine(p) || (run.length && !follows(run[run.length - 1], p))) {
            align(run);
            run = oneLine(p) ? [p] : [];
            continue;
          }
          run.push(p);
        }
        align(run);
      },
    };
  },
};
