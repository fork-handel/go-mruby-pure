// Turns a live extension object into something printable: scalars kept,
// components and state-dependent predicates reduced to a marker. Only the
// label-ish thunks get called — `isVisible()` depends on app state, so its
// current answer would be a lie in a doc.

const CALLABLE = new Set(["label", "optionLabel", "displayName"]);
const SKIP = new Set(["type", "id", "extensionPointIds"]);

function value(key, v, depth) {
  if (v == null) return undefined;
  if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") return v;
  if (typeof v === "function") {
    if (!CALLABLE.has(key) || v.length > 0) return "<fn>";
    try {
      const out = v();
      return typeof out === "string" ? out : "<fn>";
    } catch {
      return "<fn>";
    }
  }
  if (Array.isArray(v)) {
    const items = v.map((x) => value(key, x, depth)).filter((x) => x !== undefined);
    return items.length ? items : undefined;
  }
  if (typeof v === "object") {
    if (v.$$typeof || v.render || v.displayName?.startsWith?.("[")) return "<Component>";
    if (depth <= 0) return "<object>";
    return describe(v, depth - 1);
  }
  return undefined;
}

export function describe(ext, depth = 2) {
  const out = {};
  for (const [key, v] of Object.entries(ext)) {
    if (SKIP.has(key)) continue;
    const printable = value(key, v, depth);
    if (printable !== undefined && printable !== "<fn>") out[key] = printable;
  }
  return out;
}

/** The one-line summary a table cell gets. */
export function summarize(props) {
  const parts = [];
  for (const [k, v] of Object.entries(props)) {
    if (v === "<Component>" || v === "<object>") continue;
    if (typeof v === "object") {
      const inner = summarize(v);
      if (inner) parts.push(`${k}: ${inner}`);
    } else {
      parts.push(`${k}: ${v}`);
    }
  }
  return parts.join(", ");
}
