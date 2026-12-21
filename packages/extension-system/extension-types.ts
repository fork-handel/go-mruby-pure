import {BehaviorSubject} from 'rxjs';
import type {ComponentType} from 'react';
import type { IconName } from "@plaatfm/ui/GtkImage";
import type { Dispatch, Node } from "@plaatfm/extension-system/external-apps/nodes";
import type { Rule } from "@plaatfm/extension-system/visibility";

import { debug } from "@plaatfm/ui/debug";

export type ExtensionBase = {
  id: string;
  /** The points this extension fills. Every extension names at least one. */
  extensionPointIds: string[];
  /** When this extension applies. No rule means always. */
  isVisible?: Rule;
  /** Set when this extension is one of the choices for an extension point's `userPreference`. */
  userPreference?: { optionLabel: string };
};

/** A menu entry in the applications menu. */
export type AppMenuItemExtension = ExtensionBase & {
  type: "appMenuItem";
  label: () => string;
  icon?: IconName;
  color?: string;
  /**
   * Which half of the menu this sits in. The apps come first, then a
   * separator, then the entries that configure the client rather than being
   * somewhere to work. Unset means an app.
   */
  section?: "apps" | "settings";
  priority?: number;
  href?: string;
  url?: string;
  onPress?: () => void;
};

/** A menu entry that carries out an action, named by its id (see src/init/actions.ts). */
export type MenuItemExtension = ExtensionBase & {
  type: "menuItem";
  /** The id of the action this entry carries out, e.g. "file.rename". */
  action: string;
  label: string;
  icon?: IconName;
  /** Lower sorts first. */
  priority?: number;
  /** "primary" entries are grouped under one "Open with…" flyout instead of listed inline. */
  category?: "primary" | "secondary" | "tertiary" | "quaternary";
  /** Renders in the destructive style wherever the entry is shown. */
  destructive?: boolean;
  /** Shown at the row's end. */
  shortcut?: string;
  /** A URL rather than a named icon. */
  img?: string;
  /** Shown instead of the label's tooltip when the entry is unavailable. */
  disabledTooltip?: string;
  /** When the entry is offered for the current selection. */
  isEnabled?: Rule;
  /**
   * Passed to the command after the server URL. A string of the form `{a.b}` is read from the
   * selection's context (the paths `isEnabled` reads); other text around it is kept.
   */
  args?: unknown[];
};

/** Arbitrary UI injected into a slot. */
export type CustomComponentExtension = ExtensionBase & {
  type: "customComponent";
  render: ComponentType;
  /**
   * The same UI as data, for a host that does not render React -- the GTK
   * shell draws real widgets from this and `render` never runs there. Only a
   * contributed extension has one; a compiled-in component does not.
   */
  node?: Node;
  /** What an action in `node` does. Set with it. */
  dispatch?: Dispatch;
};

/** An entry in an app's sidebar navigation. */
export type SidebarNavExtension = ExtensionBase & {
  type: "sidebarNav";
  label: () => string;
  icon?: IconName;
  href: string;
  /** Extra path prefixes that also mark this item active. */
  activeFor?: string[];
  priority?: number;
  /**
   * A regular app's entry carries its own press: RegularApp binds it to that
   * app's activate(), so the app switches its view and the host does not
   * route (which would reload the frame). `href` stays for active state
   * and for a deep link into the view.
   */
  onPress?: () => void;
};

/** A way of rendering a folder's contents. */
export type FolderViewExtension = ExtensionBase & {
  type: "folderView";
  folderView: {
    name: string;
    label: string;
    icon?: IconName;
    component: ComponentType<any>;
  };
};

/** A panel in the right-hand sidebar. */
export type SidebarPanelExtension = ExtensionBase & {
  type: "sidebarPanel";
  panel: {
    name: string;
    label: () => string;
    icon?: IconName;
    /** Panels declare whether they apply to the current selection. */
    isVisible?: Rule;
    isRoot?: (context: unknown) => boolean;
    component: ComponentType<any>;
  };
};

/** A search backend. */
export type SearchExtension = ExtensionBase & {
  type: "search";
  searchProvider: {
    id: string;
    displayName: string;
    available: boolean;
    search: (term: string, limit?: number, signal?: AbortSignal) => Promise<unknown>;
  };
};

/** A section in the account preferences page. */
export type AccountExtension = ExtensionBase & {
  type: "accountExtension";
  label: () => string;
  icon?: IconName;
  component: ComponentType;
};

/** A badge on a resource row. */
export type ResourceIndicatorExtension = ExtensionBase & {
  type: "resourceIndicator";
  indicator: {
    id: string;
    label: () => string;
    icon?: IconName;
    isVisible?: Rule;
    onPress?: (resource: unknown) => void;
  };
};

/** A folder-encryption engine. */
export type VaultExtension = ExtensionBase & {
  type: "vault";
  vault: {
    id: string;
    displayName: string;
    vaultRoot: string;
    encryptPath: (path: string) => Promise<string>;
    decryptPath: (path: string) => Promise<string>;
  };
};

/** A tool the copilot agent can call. */
export type CopilotToolExtension = ExtensionBase & {
  type: "copilotTool";
  name: string;
  description: string;
  parameters?: Record<string, unknown>;
  handler: (args: Record<string, unknown>) => Promise<string> | string;
  availableWhere: string;
  isAvailable?: () => boolean;
};

export type Extension =
  | AppMenuItemExtension
  | MenuItemExtension
  | CustomComponentExtension
  | SidebarNavExtension
  | FolderViewExtension
  | SidebarPanelExtension
  | SearchExtension
  | AccountExtension
  | ResourceIndicatorExtension
  | VaultExtension
  | CopilotToolExtension;

export type ExtensionType = Extension["type"];

/** The (id, extensionType) pair a component exposes as a slot. */
export type ExtensionPoint<T extends ExtensionType> = {
  id: string;
  extensionType: T;
  /** False when the point renders at most one extension (e.g. the FAB). */
  multiple?: boolean;
  /**
   * Set when the user can pick a default (or, with `multiple`, several)
   * among the extensions registered here — account/apps.tsx lists every
   * extension point with this set and renders an ExtensionPreference for it.
   */
  userPreference?: { label: string; description?: string };
};

/** What a point filter reads, as a valtio snapshot hands it over: deeply readonly. */
export type Filterable = {
  readonly id: string;
  readonly type: ExtensionType;
  readonly extensionPointIds: readonly string[];
  readonly isVisible?: Rule;
};

const log = debug("plaat:extensions");

export const extensionState = new BehaviorSubject<Extension[]>([]);

/** Register extensions. Re-registering the same id replaces it, so this survives Fast Refresh. */
export function registerExtension(...e: Extension[]) {
  const ids = new Set(e.map((x) => x.id));
  log("registerExtension", [...ids].join(","));
  extensionState.next([...extensionState.value.filter((x) => !ids.has(x.id)), ...e]);
  return () => {
    log("unregisterExtension", [...ids].join(","));
    const next = extensionState.value.filter((x) => !ids.has(x.id));
    // No-op writes are guarded: an effect cleanup that removes nothing must
    // not wake every useSyncExternalStore subscriber (spec 10, section 1).
    if (next.length === extensionState.value.length) {
      return;
    }
    extensionState.next(next);
  };
}
