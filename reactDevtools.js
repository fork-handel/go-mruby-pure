// Exposes React DevTools data (component tree, props/hooks, profiler) to
// chrome-devtools-mcp as `react_*` tools. Must evaluate before react-dom, so
// index.js imports it first. Dev builds in a browser only: it makes React
// report every commit, and throws outside a browser.
if (__DEV__ && typeof document !== "undefined") {
  require("react-devtools-cdt-mcp/register");
}
