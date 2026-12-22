import { REPO_ROOT } from "./_root.mjs";
// One set of dialog components, and no way around it.
//
// Every dialog in the app is built from `src/components/dialogs/` (FormDialog, ConfirmDialog,
// PickerDialog). Those are the only files allowed to name the raw Adwaita dialog primitives, so a
// screen cannot hand-build its own button row, title or error line -- it can only choose which of
// the shared dialogs it needs.

const DIALOGS_DIR = "src/components/dialogs/";
const UI_PACKAGE_DIR = "packages/ui/";
const PRIMITIVE = /^@plaatfm\/ui\/(?:AdwDialog|AdwAlertDialog)$/;
const RAW_ENTRY = /^@plaatfm\/ui\/(?:AdwEntryRow|GtkEntry)$/;
const SHARED = /^@\/components\/dialogs\//;

const filenameOf = (context) => {
  const raw = String(context.filename ?? context.getFilename()).replaceAll("\\", "/");
  const cwd = String(REPO_ROOT).replaceAll("\\", "/").replace(/\/+$/, "");
  return raw.startsWith(`${cwd}/`) ? raw.slice(cwd.length + 1) : raw;
};

/** @type {import('eslint').Rule.RuleModule} */
export default {
  meta: {
    type: "problem",
    docs: { description: "Dialogs are built from src/components/dialogs, never from AdwDialog/AdwAlertDialog" },
    schema: [],
    messages: {
      rawEntry:
        "A dialog's fields are `DialogEntry` (`@/components/dialogs/DialogEntry`), not `{{source}}`. Add a prop there if it cannot say what you need.",
      rawDialog:
        "Do not import `{{source}}`. Build the dialog from `@/components/dialogs/FormDialog` (prompts, forms, confirmations), `ConfirmDialog`, or `PickerDialog` (lists, grids, previews); add a prop there if it cannot say what you need.",
    },
  },

  create(context) {
    const filename = filenameOf(context);
    if (filename.startsWith(DIALOGS_DIR) || filename.startsWith(UI_PACKAGE_DIR)) return {};

    const rawEntries = [];
    let buildsDialog = false;

    return {
      ImportDeclaration(node) {
        const source = node.source.value;
        if (typeof source !== "string") return;
        if (PRIMITIVE.test(source)) context.report({ node, messageId: "rawDialog", data: { source } });
        if (SHARED.test(source)) buildsDialog = true;
        if (RAW_ENTRY.test(source)) rawEntries.push({ node, source });
      },
      "Program:exit"() {
        if (!buildsDialog) return;
        for (const { node, source } of rawEntries) context.report({ node, messageId: "rawEntry", data: { source } });
      },
    };
  },
};
