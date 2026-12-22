import { createRuleTester } from "./_test_setup.mjs";
import rule from "./navigation-single-mover.mjs";

const ruleTester = createRuleTester();

ruleTester.run("navigation-single-mover", rule, {
  valid: [
    {
      // The adapter is the one allowed owner.
      filename: "packages/core/utils/navigation.ts",
      code: `import {router} from 'expo-router';
router.push('/anything');`,
    },
    {
      // Declarative navigation is not imperative movement.
      filename: "src/components/thing.tsx",
      code: `import {Link, Redirect, usePathname, useLocalSearchParams} from 'expo-router';
export function Thing() {
  const path = usePathname();
  const params = useLocalSearchParams();
  return <Redirect href={{pathname: path, params}} />;
}`,
    },
    {
      // Tests mock the router.
      filename: "packages/core/utils/navigation.test.ts",
      code: `import {router} from 'expo-router';
router.replace('/x');`,
    },
    {
      // A navigator's own navigation object may navigate.
      filename: "src/app/(logged_in)/_layout.tsx",
      code: `import {useNavigation} from 'expo-router';
export default function Layout() {
  const navigation = useNavigation();
  navigation.navigate('(home)');
  return null;
}`,
    },
    {
      // Read-only router queries are not movement.
      filename: "src/components/thing.tsx",
      code: `import {useRouter} from 'expo-router';
export function Thing() {
  const router = useRouter();
  return router.canGoBack();
}`,
    },
  ],

  invalid: [
    {
      filename: "src/components/thing.tsx",
      code: `import {router} from 'expo-router';
router.push('/files/spaces/personal');`,
      errors: [{ messageId: "routerImport" }],
    },
    {
      filename: "src/components/thing.tsx",
      code: `import {useRouter} from 'expo-router';
export function Thing() {
  const router = useRouter();
  return () => router.replace('/files');
}`,
      errors: [{ messageId: "routerCall", data: { method: "replace" } }],
    },
    {
      filename: "src/components/thing.tsx",
      code: `import {useRouter} from 'expo-router';
export function Thing() {
  const router = useRouter();
  return () => router.navigate('/files');
}`,
      errors: [{ messageId: "routerCall", data: { method: "navigate" } }],
    },
    {
      filename: "src/components/thing.tsx",
      code: `import * as ExpoRouter from 'expo-router';
ExpoRouter.router.back();`,
      errors: [{ messageId: "routerCall", data: { method: "back" } }],
    },
  ],
});
