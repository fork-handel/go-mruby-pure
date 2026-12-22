import { createRuleTester } from "./_test_setup.mjs";
import rule from "./selection-store-ownership.mjs";

const ruleTester = createRuleTester();

ruleTester.run("selection-store-ownership", rule, {
  valid: [
    // Domain setters are the public surface.
    {
      filename: "src/extensions/files/components/ResourceList.tsx",
      code: `import {toggleSelection} from "@plaatfm/core/store/selection_store"; toggleSelection(owner, resource);`,
    },
    // The selector hook may import the raw subject.
    {
      filename: "src/hooks/selection.ts",
      code: `import {subject} from "@plaatfm/core/store/selection_store"; subject.pipe(distinctUntilChanged()).subscribe(setState);`,
    },
    // The store itself may define and use its internals.
    {
      filename: "packages/core/store/selection_store.ts",
      code: `const subject = new BehaviorSubject({}); export function toggleSelection() { subject.next({}); }`,
    },
    // Tests may import whatever they need.
    {
      filename: "packages/core/store/selection_store.test.ts",
      code: `import {setSelection} from "@plaatfm/core/store/selection_store";`,
    },
  ],

  invalid: [
    // Raw whole-array replacement from a list component.
    {
      filename: "src/extensions/files/components/ResourceList.tsx",
      code: `import {setSelection} from "@plaatfm/core/store/selection_store"; setSelection(next);`,
      errors: [{ messageId: "rawImport", data: { name: "setSelection" } }],
    },
    // Raw subject import from a route.
    {
      filename: "src/extensions/files/routes/files/trash/[...driveAliasAndItem].tsx",
      code: `import {subject} from "@plaatfm/core/store/selection_store";`,
      errors: [{ messageId: "rawImport", data: { name: "subject" } }],
    },
    // Pickers must not import the selection store at all.
    {
      filename: "src/extensions/files/components/LocationPicker.tsx",
      code: `import {toggleSelection} from "@plaatfm/core/store/selection_store";`,
      errors: [{ messageId: "pickerImport" }],
    },
    {
      filename: "src/screens/logged_in/modals/LocationPickerModal.tsx",
      code: `import {getSelection} from "@plaatfm/core/store/selection_store";`,
      errors: [{ messageId: "pickerImport" }],
    },
    // Raw internals must not be exported from the store.
    {
      filename: "packages/core/store/selection_store.ts",
      code: `export const subject = new BehaviorSubject({});`,
      errors: [{ messageId: "rawExport", data: { name: "subject" } }],
    },
    {
      filename: "packages/core/store/selection_store.ts",
      code: `export function setSelection(resources) {}`,
      errors: [{ messageId: "rawExport", data: { name: "setSelection" } }],
    },
    // Direct subject writes outside the store.
    {
      filename: "src/extensions/files/components/ResourceList.tsx",
      code: `import {subject} from "@plaatfm/core/store/selection_store"; subject.next({});`,
      errors: [{ messageId: "rawImport", data: { name: "subject" } }, { messageId: "directWrite" }],
    },
  ],
});
