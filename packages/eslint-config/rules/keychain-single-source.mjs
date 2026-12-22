// One keychain source.
//
// `src/utils/keychain/` is the platform shim (`index.ts` native,
// `index.web.ts` web) around `react-native-keychain`; `src/init/credentials.ts`
// is the only credential store built on it. Importing the native module
// anywhere else creates a second path to the same secrets, which is how
// sessions end up read from one place and written from another.

const ALLOWED_DIR = "src/utils/keychain/";
const PACKAGE = "react-native-keychain";

export default {
  meta: {
    type: "problem",
    docs: { description: "read credentials through @init/credentials, not the keychain module" },
    schema: [],
    messages: {
      singleSource: `Import credentials from \`@init/credentials\`; \`${PACKAGE}\` is wrapped by \`src/utils/keychain/\`.`,
    },
  },

  create(context) {
    const filename = String(context.filename ?? context.getFilename()).replaceAll("\\", "/");
    if (filename.includes(ALLOWED_DIR) || /\.(test|spec)\.[cm]?[jt]sx?$/.test(filename)) return {};

    const check = (node, source) => {
      if (source === PACKAGE) context.report({ node, messageId: "singleSource" });
    };

    return {
      ImportDeclaration(node) {
        check(node, node.source.value);
      },
      CallExpression(node) {
        if (node.callee.type !== "Identifier" || node.callee.name !== "require") return;
        const [source] = node.arguments;
        if (source?.type === "Literal") check(node, source.value);
      },
    };
  },
};
