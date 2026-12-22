

export type Rule = { and: readonly Rule[] } | { or: readonly Rule[] } | Leaf;

/** `context` plus exactly one operator, negated or not. */
type Leaf = { context: string } & { [K in Operator | `!${Operator}`]?: unknown };

type Operator =
  | "equals"
  | "in"
  | "includes"
  | "startsWith"
  | "endsWith"
  | "matches"
  | "lessThan"
  | "lessThanOrEquals"
  | "greaterThan"
  | "greaterThanOrEquals"
  | "isTrue"
  | "isFalse"
  | "every"
  | "some"
  | "contains"
  | "containsEvery"
  | "containsSome";/**
 * ContextRuleEngine: when an extension applies, as data -- so an app behind an
 * iframe can send one. A node is `and`/`or` over nodes, or a leaf naming one
 * signal by dot-notation path and one operator to test it with. Every operator
 * negates with an `!` prefix, so there is no `not` node.
 */
const str = (value: unknown) => (value == null ? "" : String(value));
const num = (value: unknown) => Number(value);
const arr = (value: unknown) => (Array.isArray(value) ? value : []);


const OPERATORS: Record<Operator, (value: unknown, operand: unknown) => boolean> = {
  // any type
  equals: (value, operand) => value === operand,
  in:     (value, operand) => arr(operand).includes(value),

  // string
  includes:   (value, operand) => str(value).includes(str(operand)),
  startsWith: (value, operand) => str(value).startsWith(str(operand)),
  endsWith:   (value, operand) => str(value).endsWith(str(operand)),
  matches:    (value, operand) => new RegExp(str(operand)).test(str(value)),

  // number
  lessThan:            (value, operand) => num(value) < num(operand),
  lessThanOrEquals:    (value, operand) => num(value) <= num(operand),
  greaterThan:         (value, operand) => num(value) > num(operand),
  greaterThanOrEquals: (value, operand) => num(value) >= num(operand),

  // boolean -- the key is the test, so the operand is ignored
  isTrue:  (value) => value === true,
  isFalse: (value) => value === false,

  // array. `every`/`some` take nodes, applied with each element as their root.
  every: (value, operand) => arr(value).every((element) => arr(operand).every((node) => evaluate(node as Rule, element))),
  some:  (value, operand) => arr(value).some((element) => arr(operand).every((node) => evaluate(node as Rule, element))),

  contains:      (value, operand) => arr(value).includes(operand),
  containsEvery: (value, operand) => arr(operand).every((v) => arr(value).includes(v)),
  containsSome:  (value, operand) => arr(operand).some((v) => arr(value).includes(v)),
};



/** Dot-notation path into the runtime payload. */
export function read(context: unknown, path: string) {
  return path
    .split(".")
    .reduce<unknown>((at, key) => (at == null ? undefined : (at as Record<string, unknown>)[key]), context);
}

export function evaluate(rule: Rule | undefined, context: unknown): boolean {
  if (!rule) return true;
  if ("and" in rule) return rule.and.every((node) => evaluate(node, context));
  if ("or" in rule) return rule.or.some((node) => evaluate(node, context));

  const value = read(context, rule.context);
  for (const [key, operand] of Object.entries(rule)) {
    if (key === "context") continue;
    const negated = key.startsWith("!");
    const operator = OPERATORS[(negated ? key.slice(1) : key) as Operator];
    if (!operator) {
      if (process.env.NODE_ENV !== "production") throw new Error(`no such operator: ${key}`);
      return false;
    }
    return operator(value, operand) !== negated;
  }

  // A leaf tests exactly one operator; none means the node is malformed, not
  // an extension that always applies.
  if (process.env.NODE_ENV !== "production") throw new Error(`no operator on ${rule.context}`);
  return false;
}

/** Whether `item` shows in `context`: its `isVisible` rule passes. No rule means always. */
export const isVisible = (item: { readonly isVisible?: Rule }, context: unknown) => evaluate(item.isVisible, context);
