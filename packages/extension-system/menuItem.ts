import type {ActionContext} from "@/actions/types";
import { menuContext } from "@/extensions/menuContext";
import type { MenuItemExtension } from "./extension-types";
import { evaluate, read } from "./visibility";

/** Whether the entry is offered for this selection: its `isEnabled` rule against the selection's context. */
export const isEnabled = (item: MenuItemExtension, ctx: ActionContext) => evaluate(item.isEnabled, menuContext(ctx));

/** The entry's `args` (nested arrays and objects too) with every `{path}` filled in from the selection's context. */
export function menuArgs(item: MenuItemExtension, ctx: ActionContext): unknown[] {
  const context = menuContext(ctx);
  const resolve = (arg: unknown): unknown => {
    if (Array.isArray(arg)) return arg.map(resolve);
    if (arg && typeof arg === "object") return Object.fromEntries(Object.entries(arg).map(([key, value]) => [key, resolve(value)]));
    if (typeof arg !== "string") return arg;
    const whole = arg.match(/^\{([^}]+)\}$/);
    if (whole) return read(context, whole[1]);
    return arg.replace(/\{([^}]+)\}/g, (_, path: string) => String(read(context, path) ?? ""));
  };
  return (item.args ?? []).map(resolve);
}
