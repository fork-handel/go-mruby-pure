import { createRuleTester } from "./_test_setup.mjs";
import rule from "./navigation-store-single-writer.mjs";

const ruleTester = createRuleTester();

ruleTester.run("navigation-store-single-writer", rule, {
  valid: [
    {
      filename: "src/app/_layout.tsx",
      code: `import {NavigationStore} from '@plaatfm/core/store/navigation_store';
NavigationStore.updateFromNavigationState(state);`,
    },
    {
      filename: "packages/core/utils/navigation.ts",
      code: `import {NavigationStore} from '@plaatfm/core/store/navigation_store';
NavigationStore.isScreenInStack('dialog');`,
    },
    {
      // Shell state is read from route_store instead.
      filename: "src/components/thing.tsx",
      code: `import {useNavigation} from '@/hooks/navigation';
const {route, viewing} = useNavigation();`,
    },
    {
      // Tests may construct the store directly.
      filename: "packages/core/store/navigation_store.test.ts",
      code: `import {NavigationStore} from '@plaatfm/core/store/navigation_store';
NavigationStore.reset();`,
    },
    {
      // The mirror itself exports only navigator state.
      filename: "packages/core/store/navigation_store.ts",
      code: `export const NavigationStore = {};
export function useCurrentScreen() {}`,
    },
  ],

  invalid: [
    {
      filename: "src/components/thing.tsx",
      code: `import {NavigationStore} from '@plaatfm/core/store/navigation_store';
NavigationStore.isModalOpen();`,
      errors: [{ messageId: "importer" }],
    },
    {
      filename: "packages/core/store/navigation_store.ts",
      code: `export function setRoute(route) {}`,
      errors: [{ messageId: "export", data: { name: "setRoute" } }],
    },
    {
      filename: "packages/core/store/navigation_store.ts",
      code: `export const viewerClose = {};`,
      errors: [{ messageId: "export", data: { name: "viewerClose" } }],
    },
    {
      filename: "packages/core/store/navigation_store.ts",
      code: `function getNavigation() {}
export {getNavigation};`,
      errors: [{ messageId: "export", data: { name: "getNavigation" } }],
    },
  ],
});
