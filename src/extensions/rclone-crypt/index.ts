import { defineApp } from "@/extension-system/internal/app";

/**
 * Folder encryption. The `.vault` claim is for icon mapping only -- it has no
 * `routeName`, so nothing opens a vault "with" this app; the folder view
 * handles it. The vault engine itself is a `vault` extension, registered by
 * the files app.
 */
export default defineApp({
  setup: () => ({
    appInfo: {
      name: "Rclone Crypt",
      icon: "folder-lock",
      iconFillType: "line",
      color: "var(--oc-role-secondary)",
      extensions: [
        {
          extension: "vault",
          type: "folder",
          icon: "resource-type-vault",
          iconFillType: "fill",
        },
      ],
    },
  }),
});
