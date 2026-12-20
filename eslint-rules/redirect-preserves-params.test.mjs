import { createRuleTester } from "./_test_setup.mjs";
import rule from "./redirect-preserves-params.mjs";

const ruleTester = createRuleTester();

ruleTester.run("redirect-preserves-params", rule, {
  valid: [
    {
      filename: "src/app/(logged_in)/(home)/index.tsx",
      code: `import {Redirect, useLocalSearchParams} from 'expo-router';
export default function AppIndex() {
  const params = useLocalSearchParams();
  return <Redirect href={{pathname: '/files/spaces/personal', params}} />;
}`,
    },
    {
      // Auth gates live in layouts and intentionally drop params.
      filename: "src/app/(logged_in)/_layout.tsx",
      code: `import {Redirect} from 'expo-router';
export default function Layout() {
  return <Redirect href="/(logged_out)" />;
}`,
    },
    {
      // A computed href is not something this rule can judge.
      filename: "src/app/index.tsx",
      code: `import {Redirect} from 'expo-router';
export default function Index({href}) {
  return <Redirect href={href} />;
}`,
    },
    {
      // Non-identifier params expressions cannot be traced, but they are present.
      filename: "src/app/(logged_in)/(home)/index.tsx",
      code: `import {Redirect, useLocalSearchParams} from 'expo-router';
export default function AppIndex() {
  const params = useLocalSearchParams();
  return <Redirect href={{pathname: '/x', params: {...params, extra: '1'}}} />;
}`,
    },
  ],

  invalid: [
    {
      filename: "src/app/(logged_in)/(home)/webfinger/index.tsx",
      code: `import {Redirect} from 'expo-router';
export default function Webfinger() {
  return <Redirect href="/webfinger/resolve" />;
}`,
      errors: [{ messageId: "stringHref" }],
    },
    {
      filename: "src/app/(logged_out)/index.tsx",
      code: `import {Redirect} from 'expo-router';
export default function Index() {
  return <Redirect href={\`/(logged_out)/chooser\`} />;
}`,
      errors: [{ messageId: "stringHref" }],
    },
    {
      filename: "src/app/(logged_in)/(home)/index.tsx",
      code: `import {Redirect} from 'expo-router';
export default function AppIndex() {
  return <Redirect href={{pathname: '/files/spaces/personal'}} />;
}`,
      errors: [{ messageId: "missingParams" }],
    },
    {
      filename: "src/app/(logged_in)/(home)/index.tsx",
      code: `import {Redirect} from 'expo-router';
export default function AppIndex() {
  const params = {q: 'x'};
  return <Redirect href={{pathname: '/files', params}} />;
}`,
      errors: [{ messageId: "paramsSource" }],
    },
  ],
});
