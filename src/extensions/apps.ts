import {
  APP_RCLONE_CRYPT_VAULT,
  APP_RUNTIME_HEADER_APP_MENU,
} from "@plaatfm/extension-system/extension-points";
import { RCLONE_CRYPT_VAULT } from "@plaatfm/core/constants";
import { registerExtension } from "@plaatfm/extension-system/extension-types";

/**
 * Registered by this file:
 *
 * app.files.menuItem                              appMenuItem  app.runtime.header.app-menu
 * com.github.opencloud-eu.web.rclone-crypt.vault  vault        app.rclone-crypt.vault
 */

export function registerAppExtensions() {
  return registerExtension(
    {
      id: "app.files.menuItem",
      type: "appMenuItem",
      extensionPointIds: [APP_RUNTIME_HEADER_APP_MENU],
      label: () => "Files",
      color: "#4d54b2",
      icon: "folder-open",
      priority: 10,
      href: "/files/spaces/personal",
    },
    {
      id: RCLONE_CRYPT_VAULT,
      type: "vault",
      extensionPointIds: [APP_RCLONE_CRYPT_VAULT],
      vault: {
        id: "rclone-crypt",
        displayName: "rclone crypt",
        vaultRoot: "",
        encryptPath: async (path) => path,
        decryptPath: async (path) => path,
      },
    },
  );
}
