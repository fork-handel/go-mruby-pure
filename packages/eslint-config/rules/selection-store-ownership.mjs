// Selection is per-owner state (drive + path + list instance), not one global
// blob. The store exposes domain setters keyed by owner; raw whole-array
// replacement and the raw subject stay inside selection_store.ts, the picker
// does not import the selection store at all (its navigation state is local),
// and the only whole-subject importer is the selector hook.

const STORE = "packages/core/store/selection_store.ts";
const HOOK = "src/hooks/selection.ts";
const RAW = new Set(["subject", "setSelection", "setAvailable", "getSelection"]);
const PICKER = /(LocationPicker|FilePicker|SaveAsModal|PickerHost)/;

export default {
  meta: {
    type: "problem",
    docs: { description: "selection store is keyed by owner; raw subject/setSelection stay inside it, pickers never import it" },
    schema: [],
    messages: {
      rawImport: "`{{name}}` is raw selection-store internals. Use the per-owner domain setters (`toggleSelection(owner, …)`, `clearSelection(owner)`, …) or the per-owner selector hook.",
      pickerImport: "Pickers must not import the selection store; picker navigation/selection is local to the picker.",
      rawExport: "`{{name}}` must not be exported from selection_store.ts; export per-owner domain setters and per-owner subject factories instead.",
      directWrite: "Do not call `subject.next` on the selection store outside selection_store.ts; use its domain setters.",
    },
  },
  create(context) {
    const filename = String(context.filename ?? context.getFilename()).replaceAll("\\", "/");
    const isStore = filename === STORE || filename.endsWith("/" + STORE);
    const isTest = /\.(test|spec)\.[cm]?[jt]sx?$/.test(filename);
    const rawLocals = new Set();
    return {
      ImportDeclaration(node) {
        if (!node.source.value.endsWith("selection_store")) return;
        for (const spec of node.specifiers) {
          const imported = spec.imported?.name;
          if (imported && RAW.has(imported)) rawLocals.add(spec.local.name);
          if (isTest || isStore) continue;
          if (PICKER.test(filename)) {
            context.report({node: spec, messageId: "pickerImport"});
          } else if (RAW.has(imported) && filename !== HOOK && !filename.endsWith("/" + HOOK)) {
            context.report({node: spec, messageId: "rawImport", data: {name: imported}});
          }
        }
      },
      ExportNamedDeclaration(node) {
        if (!isStore) return;
        const names = [];
        for (const spec of node.specifiers) names.push(spec.exported.name ?? spec.exported.value);
        if (node.declaration?.type === "VariableDeclaration") {
          for (const d of node.declaration.declarations) if (d.id.type === "Identifier") names.push(d.id.name);
        }
        if (node.declaration?.id?.type === "Identifier") names.push(node.declaration.id.name);
        for (const name of names) if (RAW.has(name)) context.report({node, messageId: "rawExport", data: {name}});
      },
      CallExpression(node) {
        if (isStore || isTest) return;
        const callee = node.callee;
        if (callee.type === "MemberExpression" && !callee.computed &&
            callee.property.type === "Identifier" && callee.property.name === "next" &&
            callee.object.type === "Identifier" && rawLocals.has(callee.object.name)) {
          context.report({node, messageId: "directWrite"});
        }
      },
    };
  },
};
