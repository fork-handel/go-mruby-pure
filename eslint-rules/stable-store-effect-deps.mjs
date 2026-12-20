// Effects that write to a shared store must have stable dependencies.
//
// The failure this catches: a screen subscribes to a store (for example
// `useExtensionPoint`, which reads extension state), renders content that is
// rebuilt on every render (a JSX element, an array of header actions), and a
// component below it registers that content into the same store from a
// `useEffect` whose dependency array holds those fresh values. Registering
// emits on the store, the subscriber re-renders, the values are new again, and
// React aborts with "Maximum update depth exceeded" -- reported at whichever
// component last called setState (often FlashList's layout effect, not the
// effect that started the loop).
//
// So: when an effect writes to a store, every dependency must have a stable
// identity. Values created during render are not stable; neither are results
// of hooks that do not memoize; a prop is only provably stable when its type
// annotation is a primitive. Read a handler through a ref, or hold the value
// in useMemo/useCallback, instead (the pattern `AppBar.tsx` documents).

const EFFECTS = new Set(["useEffect", "useLayoutEffect"]);

const DEFAULT_WRITERS = [
  "registerExtension",
  "setViewing",
  "setRoute",
  "setAppBar",
  "extensionState.next",
];

const DEFAULT_STABLE_HOOKS = [
  "useState",
  "useReducer",
  "useRef",
  "useCallback",
  "useMemo",
  "useDispatch",
  "useIsFocused",
];

const PRIMITIVE_TYPES = new Set([
  "TSStringKeyword",
  "TSNumberKeyword",
  "TSBooleanKeyword",
  "TSBigIntKeyword",
  "TSNullKeyword",
  "TSUndefinedKeyword",
  "TSVoidKeyword",
  "TSNeverKeyword",
  "TSLiteralType",
  "TSAnyKeyword",
  "TSUnknownKeyword",
]);

const PRIMITIVE_CALLS = new Set([
  "Boolean",
  "String",
  "Number",
  "parseInt",
  "parseFloat",
  "JSON.stringify",
  "Math.min",
  "Math.max",
  "Math.round",
  "Math.floor",
  "Math.ceil",
  "Math.abs",
]);

const isFunction = (node) =>
  node.type === "FunctionDeclaration" ||
  node.type === "FunctionExpression" ||
  node.type === "ArrowFunctionExpression";

const calleeName = (callee) => {
  if (callee.type === "Identifier") return callee.name;
  if (callee.type === "MemberExpression" || callee.type === "OptionalMemberExpression") {
    const object = callee.object.type === "Identifier" ? callee.object.name : undefined;
    const property = !callee.computed && callee.property.type === "Identifier" ? callee.property.name : undefined;
    if (object && property) return `${object}.${property}`;
    return property;
  }
  return undefined;
};

/** Calls a writer inside this effect body, ignoring nested callbacks. */
function containsWriter(root, writers) {
  let found = false;
  const visit = (node, isRoot = false) => {
    if (found || !node || typeof node !== "object") return;
    if (Array.isArray(node)) {
      for (const item of node) visit(item);
      return;
    }
    if (typeof node.type !== "string") return;
    if (!isRoot && isFunction(node)) return;
    if (node.type === "CallExpression" && writers.has(calleeName(node.callee))) {
      found = true;
      return;
    }
    for (const key of Object.keys(node)) {
      if (key === "parent" || key === "loc" || key === "range" || key === "tokens" || key === "comments") continue;
      visit(node[key]);
    }
  };
  visit(root, true);
  return found;
}

// Props whose type is one of these are values built during render, so their
// identity changes whenever the parent does. An annotated type we cannot
// resolve is left alone: the rule only reports what it can prove.
const UNSTABLE_TYPE_NAMES = new Set([
  "ReactNode",
  "ReactElement",
  "ReactChild",
  "ReactFragment",
  "Element",
  "JSX.Element",
]);

/**
 * "stable" (a primitive), "unstable" (definitely an object/member built in
 * render) or "unknown" (a named type the rule cannot resolve).
 */
function classifyType(type) {
  if (!type) return "unknown";
  if (PRIMITIVE_TYPES.has(type.type)) return "stable";
  switch (type.type) {
    case "TSArrayType":
    case "TSFunctionType":
    case "TSConstructorType":
    case "TSTypeLiteral":
    case "TSObjectKeyword":
      return "unstable";
    case "TSTypeReference": {
      const name = type.typeName.type === "Identifier" ? type.typeName.name : null;
      const qualified = type.typeName.type === "TSQualifiedName" ? `${type.typeName.left.name}.${type.typeName.right.name}` : null;
      return UNSTABLE_TYPE_NAMES.has(name) || UNSTABLE_TYPE_NAMES.has(qualified) ? "unstable" : "unknown";
    }
    case "TSUnionType":
    case "TSIntersectionType": {
      const kinds = type.types.map(classifyType);
      if (kinds.includes("unstable")) return "unstable";
      return kinds.every((kind) => kind === "stable") ? "stable" : "unknown";
    }
    case "TSParenthesizedType":
      return classifyType(type.typeAnnotation);
    case "TSTypeOperator":
      return classifyType(type.typeAnnotation);
    default:
      return "unknown";
  }
}

function findVariable(scope, name) {
  for (let current = scope; current; current = current.upper) {
    if (current.set.has(name)) return current.set.get(name);
  }
  return undefined;
}

/**
 * The type annotation for a parameter, including a property pulled out of a
 * destructured parameter (`{path}: {path: string}` has its annotation on the
 * ObjectPattern, not on `path`).
 */
function parameterType(identifier) {
  if (identifier.typeAnnotation) return identifier.typeAnnotation.typeAnnotation;

  let pattern;
  for (let current = identifier.parent; current; current = current.parent) {
    if (current.type === "ObjectPattern" || current.type === "ArrayPattern") pattern = current;
    if (isFunction(current)) break;
  }
  const annotation = pattern?.typeAnnotation?.typeAnnotation;
  if (!annotation) return undefined;

  if (pattern.type === "ObjectPattern" && annotation.type === "TSTypeLiteral") {
    const member = annotation.members.find(
      (candidate) => candidate.key?.type === "Identifier" && candidate.key.name === identifier.name,
    );
    return member?.typeAnnotation?.typeAnnotation;
  }
  return annotation;
}

export default {
  meta: {
    type: "problem",
    docs: { description: "effects that write to a shared store must have stable dependencies" },
    schema: [
      {
        type: "object",
        properties: {
          writers: { type: "array", items: { type: "string" } },
          stableHooks: { type: "array", items: { type: "string" } },
        },
        additionalProperties: false,
      },
    ],
    messages: {
      missingDeps:
        "This effect writes to a shared store but has no dependency array, so it runs every render and re-registers forever. Give it stable dependencies or read the values through a ref.",
      unstableDep:
        "`{{name}}` is rebuilt on every render and this effect writes to a shared store: registering emits on that store, a subscriber in the same tree re-renders, and React aborts with \"Maximum update depth exceeded\". Memoize it (useMemo/useCallback) or read it through a ref.",
    },
  },

  create(context) {
    const options = context.options[0] ?? {};
    const writers = new Set([...DEFAULT_WRITERS, ...(options.writers ?? [])]);
    const stableHooks = new Set([...DEFAULT_STABLE_HOOKS, ...(options.stableHooks ?? [])]);
    const sourceCode = context.sourceCode;

    // One-level indirection: a local function whose body calls a writer is
    // itself a writer (ResourceList's prune effect calls apply(), which
    // calls setSelection — invisible to a direct-call check).
    const localWriters = new Set();
    const collectWrappers = (node) => {
      if (!node || typeof node !== "object") return;
      if (Array.isArray(node)) return node.forEach(collectWrappers);
      if (node.type === "FunctionDeclaration" && node.id && containsWriter(node.body, writers)) localWriters.add(node.id.name);
      if (node.type === "VariableDeclarator" && node.id?.type === "Identifier" &&
          (node.init?.type === "ArrowFunctionExpression" || node.init?.type === "FunctionExpression") &&
          containsWriter(node.init.body, writers)) localWriters.add(node.id.name);
      for (const key of Object.keys(node)) {
        if (key === "parent" || key === "loc" || key === "range") continue;
        collectWrappers(node[key]);
      }
    };

    const isStable = (node, scope, seen = new Set()) => {
      if (!node) return true;
      switch (node.type) {
        case "Literal":
        case "TemplateLiteral":
        case "BinaryExpression":
        case "UnaryExpression":
        case "UpdateExpression":
        case "MemberExpression":
        case "OptionalMemberExpression":
        case "MetaProperty":
        case "ThisExpression":
          return true;

        case "ChainExpression":
          return isStable(node.expression, scope, seen);

        case "TSAsExpression":
        case "TSSatisfiesExpression":
        case "TSNonNullExpression":
        case "TSTypeAssertion":
          return isStable(node.expression, scope, seen);

        case "LogicalExpression":
          return isStable(node.left, scope, seen) && isStable(node.right, scope, seen);

        case "ConditionalExpression":
          return isStable(node.consequent, scope, seen) && isStable(node.alternate, scope, seen);

        case "ArrayExpression":
        case "ObjectExpression":
        case "JSXElement":
        case "JSXFragment":
        case "ArrowFunctionExpression":
        case "FunctionExpression":
        case "ClassExpression":
          return false;

        case "CallExpression":
        case "OptionalCallExpression": {
          const name = calleeName(node.callee);
          if (name && stableHooks.has(name)) return true;
          if (name && name.startsWith("use")) return false;
          if (name && PRIMITIVE_CALLS.has(name)) return true;
          // An ordinary call is unknown; only flag it when what it is built
          // from is itself unstable (e.g. availableActions(ctx, toolbarActions)).
          return node.arguments.every((argument) => isStable(argument, scope, seen));
        }

        case "Identifier": {
          const variable = findVariable(scope, node.name);
          if (!variable) return true;
          const def = variable.defs[0];
          if (!def) return true;
          if (def.type === "ImportBinding") return true;
          if (def.type === "FunctionName") return false;
          if (def.type === "Parameter") {
            // An untyped prop has no promise of stability. An annotated one
            // is reported only when the type is definitely not a primitive;
            // named types the rule cannot resolve are left to review.
            const type = parameterType(def.name);
            if (!type) return false;
            return classifyType(type) !== "unstable";
          }
          if (def.type === "Variable") {
            if (seen.has(variable)) return true;
            seen.add(variable);
            const declarator = def.node;
            // Destructuring extracts fields, which are values, not identities.
            if (declarator.id?.type !== "Identifier") return true;
            if (!declarator.init) return true;
            return isStable(declarator.init, sourceCode.getScope(declarator.init), seen);
          }
          return true;
        }

        default:
          return true;
      }
    };

    return {
      Program(node) { collectWrappers(node); },
      CallExpression(node) {
        const name = calleeName(node.callee);
        if (!name || !EFFECTS.has(name)) return;
        const callback = node.arguments[0];
        if (!callback || !isFunction(callback)) return;
        if (!containsWriter(callback.body, new Set([...writers, ...localWriters]))) return;

        const deps = node.arguments[1];
        if (!deps) {
          context.report({ node, messageId: "missingDeps" });
          return;
        }
        if (deps.type !== "ArrayExpression") return;

        const scope = sourceCode.getScope(deps);
        for (const element of deps.elements) {
          if (!element) continue;
          if (isStable(element, scope)) continue;
          context.report({
            node: element,
            messageId: "unstableDep",
            data: { name: sourceCode.getText(element).slice(0, 60) },
          });
        }
      },
    };
  },
};
