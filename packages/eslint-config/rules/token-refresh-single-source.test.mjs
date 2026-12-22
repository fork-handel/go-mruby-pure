import { createRuleTester } from "./_test_setup.mjs";
import rule from "./token-refresh-single-source.mjs";

const ruleTester = createRuleTester();

ruleTester.run("token-refresh-single-source", rule, {
  valid: [
    {
      filename: "src/init/token_refresh.ts",
      code: `import {isTransientError, refresh} from '@plaatfm/core/utils/oidc';`,
    },
    {
      filename: "src/components/login.tsx",
      code: `import {authorize} from '@plaatfm/core/utils/oidc';`,
    },
    {
      filename: "src/app/(logged_out)/sso.tsx",
      code: `import {authorize} from '@/utils/oidc/index';`,
    },
    {
      filename: "src/init/token_refresh.test.ts",
      code: `import {refresh} from '@plaatfm/core/utils/oidc';`,
    },
  ],

  invalid: [
    {
      filename: "src/components/login.tsx",
      code: `import {refresh} from '@plaatfm/core/utils/oidc';`,
      errors: [{ messageId: "refresh" }],
    },
    {
      filename: "src/app/(logged_out)/sso.tsx",
      code: `import * as oidc from '@plaatfm/core/utils/oidc';
oidc.refresh('https://x', 'id', 'token');`,
      errors: [{ messageId: "refresh" }],
    },
  ],
});
