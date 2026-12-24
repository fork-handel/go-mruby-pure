export type ThemeName = "light" | "dark";

/** ui_defaults is "UITheme=dark;...": the host's theme, dark unless it says light. An app with no file has none: dark. */
export function themeName(uiDefaults = ""): ThemeName {
  const pair = uiDefaults.split(";").find((p) =>
    p.trim().startsWith("UITheme=")
  );
  return pair?.split("=")[1]?.trim() === "light" ? "light" : "dark";
}
