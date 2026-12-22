// All Adwaita styles are defined in one place: components/adw/gtk.ts.
//
// A component that declares its own `tv({...})` config splits the styling
// across files, so the Adwaita look drifts from the definition and nothing
// catches it. Components must import their preset from gtk.ts instead.

/** @type {import('eslint').Rule.RuleModule} */
const rule = {
  meta: {
    type: "problem",
    docs: { description: "Adwaita components take their styles from components/adw/gtk.ts and never declare their own." },
    schema: [{ type: "object", properties: { ignore: { type: "array", items: { type: "string" } } }, additionalProperties: false }],
    messages: {
      localConfig: "{{name}} declares its own styles; move the config to components/adw/gtk.ts and import it.",
      notShared: "{{name}} does not import its styles from components/adw/gtk.ts.",
    },
  },

  create(context) {
    const ignore = new Set(context.options[0]?.ignore ?? []);
    const name = context.filename.split("/").pop().replace(/\.tsx?$/, "");
    // Only components; gtk.ts itself is the definition file.
    if (ignore.has(name) || !/^[A-Z]/.test(name)) return {};

    let shared = false;
    let styled = false;

    return {
      ImportDeclaration(node) {
        if (node.source.value === "@/components/adw/gtk") shared = true;
      },

      JSXAttribute(node) {
        if (node.name.name === "className") styled = true;
      },

      CallExpression(node) {
        if (node.callee.name !== "tv") return;
        styled = true;
        // `tv({ extend: … })` is a re-export of a shared config; anything else is local.
        const argument = node.arguments[0];
        if (argument?.type !== "ObjectExpression") return;
        const local = !argument.properties.some(
          (property) => property.type === "Property" && (property.key.name ?? property.key.value) === "extend",
        );
        if (local) context.report({ node, messageId: "localConfig", data: { name } });
      },

      "Program:exit"(node) {
        // A component with no styles of its own has nothing to import.
        if (styled && !shared) context.report({ node, messageId: "notShared", data: { name } });
      },
    };
  },
};

export default rule;
