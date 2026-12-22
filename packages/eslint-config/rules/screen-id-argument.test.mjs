import { createRuleTester } from "./_test_setup.mjs";
import rule from "./screen-id-argument.mjs";

const ruleTester = createRuleTester();

const imports = `import {Screens} from '@plaatfm/core/constants';
import {navigateToScreen, navigateToScreenWithBaseRoute, dismissAllRoutesAndPopToScreen} from '@plaatfm/core/utils/navigation';
import {NavigationStore} from '@plaatfm/core/store/navigation_store';`;

ruleTester.run("screen-id-argument", rule, {
  valid: [
    {
      filename: "src/components/thing.tsx",
      code: `${imports}
navigateToScreen(Screens.HOME);
navigateToScreenWithBaseRoute('/base', Screens.SEARCH);
dismissAllRoutesAndPopToScreen(Screens.DIALOG);
NavigationStore.isScreenInStack(Screens.ACTIONS);`,
    },
    {
      // A value carrying the union is the intended escape from the registry.
      filename: "src/components/thing.tsx",
      code: `${imports}
import type {AvailableScreens} from '@plaatfm/core/types/screens/navigation';
const id: AvailableScreens = Screens.HOME;
navigateToScreen(id);`,
    },
    {
      // Tests may call the adapter with fixtures.
      filename: "packages/core/utils/navigation.test.ts",
      code: `${imports}
navigateToScreen('/(logged_in)/(home)');`,
    },
  ],

  invalid: [
    {
      filename: "src/components/thing.tsx",
      code: `${imports}
navigateToScreen('/(logged_in)/(home)');`,
      errors: [{ messageId: "literal" }],
    },
    {
      filename: "src/components/thing.tsx",
      code: `${imports}
const drive = 'personal';
navigateToScreen(\`/files/spaces/\${drive}\`);`,
      errors: [{ messageId: "literal" }],
    },
    {
      filename: "src/components/thing.tsx",
      code: `${imports}
navigateToScreen(Screens.HOME as never);`,
      errors: [{ messageId: "asNever" }],
    },
    {
      // Aliased imports still count.
      filename: "src/components/thing.tsx",
      code: `import {navigateToScreen as go} from '@plaatfm/core/utils/navigation';
go('/(logged_in)/(home)');`,
      errors: [{ messageId: "literal" }],
    },
    {
      // The screen id is the second argument of the base-route variant.
      filename: "src/components/thing.tsx",
      code: `${imports}
navigateToScreenWithBaseRoute('/(logged_in)', 'home');`,
      errors: [{ messageId: "literal" }],
    },
    {
      filename: "src/components/thing.tsx",
      code: `${imports}
NavigationStore.isScreenInStack('home');`,
      errors: [{ messageId: "literal" }],
    },
  ],
});
