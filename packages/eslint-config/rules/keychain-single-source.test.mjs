import { createRuleTester } from "./_test_setup.mjs";
import rule from "./keychain-single-source.mjs";

const ruleTester = createRuleTester();

ruleTester.run("keychain-single-source", rule, {
  valid: [
    {
      filename: "src/utils/keychain/index.ts",
      code: `export {getInternetCredentials} from 'react-native-keychain';`,
    },
    {
      filename: "src/init/credentials.ts",
      code: `import * as KeyChain from '@plaatfm/core/utils/keychain';`,
    },
    {
      filename: "src/components/server.tsx",
      code: `import {getServerCredentials} from '@init/credentials';`,
    },
  ],

  invalid: [
    {
      filename: "src/components/server.tsx",
      code: `import {setInternetCredentials} from 'react-native-keychain';`,
      errors: [{ messageId: "singleSource" }],
    },
    {
      filename: "src/hooks/saved_accounts.ts",
      code: `const keychain = require('react-native-keychain');`,
      errors: [{ messageId: "singleSource" }],
    },
  ],
});
