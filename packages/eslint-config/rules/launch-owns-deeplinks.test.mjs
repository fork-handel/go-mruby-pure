import { createRuleTester } from "./_test_setup.mjs";
import rule from "./launch-owns-deeplinks.mjs";

const ruleTester = createRuleTester();

ruleTester.run("launch-owns-deeplinks", rule, {
  valid: [
    {
      filename: "src/app/(logged_in)/_layout.tsx",
      code: `import {Redirect} from 'expo-router';
export default function Layout() {
  return <Redirect href="/(logged_out)" />;
}`,
    },
    {
      filename: "src/app/(logged_in)/(home)/index.tsx",
      code: `import {Redirect, useLocalSearchParams} from 'expo-router';
export default function Index() {
  const params = useLocalSearchParams();
  return <Redirect href={{pathname: '/files/spaces/personal', params}} />;
}`,
    },
    {
      filename: "src/app/index.tsx",
      code: `import {propsToParams} from '@plaatfm/core/utils/route_params';
const href = {pathname: '/x', params: propsToParams({})};
export default function Index() { return <Redirect href={href} />; }`,
    },
  ],

  invalid: [
    {
      filename: "src/app/(logged_in)/_layout.tsx",
      code: `import {Redirect} from 'expo-router';
export default function Layout() {
  return <Redirect href={{pathname: '/(logged_out)', params: {redirectUrl: '/f/abc'}}} />;
}`,
      errors: [{ messageId: "layoutParams" }],
    },
    {
      filename: "src/app/(logged_out)/_layout.tsx",
      code: `import {setPendingRedirect} from '@plaatfm/core/store/pending_redirect';
setPendingRedirect('/f/abc');`,
      errors: [{ messageId: "redirectStore", data: { source: "@plaatfm/core/store/pending_redirect" } }],
    },
  ],
});
