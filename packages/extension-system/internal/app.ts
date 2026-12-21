import type { ComponentType } from "react";
import type { PreviewViewProps } from "@plaatfm/extension-system";
import type {ApplicationInformation, AppConfig} from '@plaatfm/extension-system/types';
import type { Extension } from "@plaatfm/extension-system/extension-types";

/**
 * Port of upstream's ClassicApplicationScript (web-pkg/src/apps/types.ts).
 *
 * An app is the unit of contribution: it declares who it is, what it puts in
 * the points' slots, and the conditions it gates on.
 * Internal apps return this from `setup()`; external (iframe) apps send the
 * serializable parts of it over comlink.
 *
 * `appInfo.extensions` is upstream's name for an app's FILE-TYPE claims and
 * stays that. Registry contributions are `extensions` here -- the two are
 * unrelated despite the name.
 */
export type AppManifest = {
  appInfo: ApplicationInformation;
  /** What this app contributes, to its own points or anyone else's. */
  extensions?: Extension[];
  /**
   * Run once after this app's declarations are registered, for anything that
   * cannot be static -- upstream's `initialize`. Returning a function tears it
   * down. The files app uses it for the + New menu, whose entries derive from
   * file-type claims that only arrive once /app/list answers.
   */
  initialize?: () => (() => void) | void;
  /**
   * The component the preview shell mounts for files this app's claims
   * resolve to. Registered by the app's loader (src/extensions/load.ts) under this app's id; the shell
   * looks it up by the resolved claim, never by app-id switch.
   */
  previewHandler?: ComponentType<PreviewViewProps>;
};

export type AppSetupOptions = {
  /** This app's slice of config.json, as upstream's `applicationConfig`. */
  applicationConfig: AppConfig;
};

/**
 * Declares an app. Mirrors `defineWebApplication`: it only returns its
 * argument, so the value is a plain object the loader calls -- the point is
 * the type, and that `setup` runs after config is available.
 */
export type AppDefinition = {
  setup: (options: AppSetupOptions) => AppManifest;
};

export const defineApp = (args: AppDefinition): AppDefinition => args;
