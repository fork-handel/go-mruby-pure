import type { MenuItemExtension } from "./extension-types";
import { evaluate, read } from "./visibility";
import type {Drive} from "@plaatfm/extension-system/types";
import type {Resource} from "@plaatfm/extension-system/types";


/** What a menu is opened for: the drive and folder, and the resources selected in it. Rules and `args` read this. */
export type MenuSelection = {
  serverUrl: string;
  driveId: string;
  /** The folder currently open. */
  path: string;
  /** DAV permission letters of the folder currently open, when the view resolved one (`folder.canCreate`). */
  folderPermissions?: string;
  resources: Resource[];
  /** The drive/space the selection is in (used by the space actions). */
  drive?: Drive;
};

/** Whether the entry is offered: its `isEnabled` rule against `context`, which the host builds from the selection. */
export const isEnabled = (item: MenuItemExtension, context: unknown) => evaluate(item.isEnabled, context);

/** The entry's `args` (nested arrays and objects too) with every `{path}` filled in from `context`. */
export function menuArgs(item: MenuItemExtension, context: unknown): unknown[] {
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
