import type { ReactNode } from "react";
import type {Resource} from "@plaatfm/extension-system/types";

/**
 * Types shared between the preview shell (in src/) and the preview
 * handler extensions. Lives in the extension-system package because
 * every handler takes one as its prop — nothing that extensions
 * reference may stay behind in the application.
 *
 * (`Resource` is a type-only import from the app's API layer for now.)
 */

/**
 * Ported from web-app-preview/src/helpers/types.ts. `url` is dropped in favour
 * of driveId + resource.path — every RN source pulls bytes through
 * webdav.source() (auth headers), it never gets a bare URL prop.
 */
/**
 * The preview shell's contract with a preview handler extension: the
 * shell (in src/) owns drive/resource loading, chrome (AppWrapper,
 * details pane, close-to-folder) and selects the handler by claim; the
 * handler renders only its content and registers the chrome it needs —
 * save actions, tools, and its own unsaved-changes close guard — via
 * `setChrome`. `onClose` is the shell's close (back to the folder),
 * invoked by the handler only after its own guard passes.
 */
export type PreviewHandlerAction = {
  id: string;
  label: string;
  icon?: string;
  onPress: () => void;
};

export type PreviewHandlerChrome = {
  mainActions?: PreviewHandlerAction[];
  menuActions?: PreviewHandlerAction[];
  tools?: ReactNode;
  onCloseRequest?: () => void | Promise<void>;
};

/** The claim that resolved this file to a handler (structural subset of the apps store's claim). */
export type PreviewClaim = {
  app?: string;
  name?: string;
  routeName?: string;
  mimeType?: string;
  extension?: string;
};

export type PreviewViewProps = {
  driveId: string;
  driveAlias?: string;
  path: string;
  resource: Resource;
  claim?: PreviewClaim;
  /**
   * `read` in the preview screen, `write` in the editor (`/f/<fileId>`). External apps are launched
   * with the matching token; built-in apps may ignore it.
   */
  mode?: PreviewMode;
  onClose: () => void;
  setChrome: (chrome: PreviewHandlerChrome) => void;
};

export type PreviewMode = "read" | "write";

export type MediaFile = {
  id: string;
  name: string;
  ext: string;
  mimeType: string;
  isVideo: boolean;
  isImage: boolean;
  isAudio: boolean;
  /** web's `isMotionOrLivePhoto(file)` — an embedded clip or a paired one. */
  isMotionOrLivePhoto: boolean;
  resource: Resource;
};
