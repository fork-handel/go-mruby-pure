// Shared shape detection: an object literal with an `extensionType` is an
// extension point.

export const propertyNamed = (obj, name) =>
  obj.properties.find((p) => p.type === "Property" && p.key.type === "Identifier" && p.key.name === name);

export const isPoint = (node) =>
  node?.type === "ObjectExpression" && !!propertyNamed(node, "extensionType");

/** `app.runtime.header.app-menu` -> `APP_RUNTIME_HEADER_APP_MENU` */
export const constantName = (id) => id.replace(/[^A-Za-z0-9]+/g, "_").toUpperCase();
