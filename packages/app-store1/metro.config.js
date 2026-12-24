const { getDefaultConfig } = require("expo/metro-config");
const { withUniwindConfig } = require("uniwind/metro");
const path = require("node:path");

const config = getDefaultConfig(__dirname);

const UI = path.resolve(__dirname, "../../packages/ui");
config.watchFolders = [...(config.watchFolders ?? []), UI, path.resolve(__dirname, "../../assets")];
const resolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, name, platform) => {
  const resolve = (ctx, request) => (resolveRequest ?? ctx.resolveRequest)(ctx, request, platform);
  if (name === "@plaatfm/ui" || name.startsWith("@plaatfm/ui/")) {
    return resolve(context, path.join(UI, name.slice("@plaatfm/ui".length)));
  }
  const bare = !name.startsWith(".") && !path.isAbsolute(name);
  if (bare && context.originModulePath.startsWith(UI + path.sep)) {
    return resolve({ ...context, originModulePath: path.join(__dirname, "index.js") }, name);
  }
  return resolve(context, name);
};

module.exports = withUniwindConfig(config, {
  cssEntryFile: "./global.css",
  dtsFile: "./uniwind-types.d.ts",
});
