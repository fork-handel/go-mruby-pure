/**
 * The `.excalidraw` wire format.
 *
 * A drawing is not a bare array of elements: it is a document carrying its
 * elements, the scene settings, and the binary files its images refer to.
 * Writing only the elements, as this port did, loses every image and makes a
 * file nothing else can open -- and a file written by anything else parses to
 * an object where an array was expected, so it opens blank.
 *
 * The shape is upstream's (web-app-excalidraw/src/adapters/excalidrawAdapter.ts).
 */
export type ExcalidrawFile = {
  type: "excalidraw";
  version: number;
  source: string;
  elements: unknown[];
  appState: SceneSettings;
  files: Record<string, unknown>;
};

/**
 * The part of Excalidraw's appState that belongs to the document rather than
 * the viewer. Scroll, zoom, selection and the active tool are per client and
 * must never be written to the file.
 */
export type SceneSettings = {
  viewBackgroundColor: unknown;
  gridSize: unknown;
};

const SOURCE = "plaat-fm-excalidraw";
const SCENE_SETTING_KEYS = ["viewBackgroundColor", "gridSize"] as const;
const DEFAULTS: SceneSettings = { viewBackgroundColor: "#ffffff", gridSize: null };

export function pickSceneSettings(appState: Record<string, unknown> | undefined): SceneSettings {
  const picked = { ...DEFAULTS };
  if (!appState) return picked;
  for (const key of SCENE_SETTING_KEYS) {
    if (appState[key] !== undefined) picked[key] = appState[key];
  }
  return picked;
}

/**
 * Reads a file's contents. An unparseable file throws rather than opening a
 * blank canvas: the user would draw on it and the next save would silently
 * overwrite whatever was in there.
 */
export function parseExcalidraw(content: string): Omit<ExcalidrawFile, "type" | "version" | "source"> {
  if (!content.trim()) return { elements: [], appState: pickSceneSettings(undefined), files: {} };

  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch (cause) {
    throw new Error(`"${content.slice(0, 32)}…" is not a valid Excalidraw file`, { cause });
  }

  // A bare array is what this port used to write; read it so those files keep
  // opening, and the next save upgrades them.
  if (Array.isArray(parsed)) {
    return { elements: parsed, appState: pickSceneSettings(undefined), files: {} };
  }

  const file = parsed as Partial<ExcalidrawFile> & { appState?: Record<string, unknown> };
  return {
    elements: Array.isArray(file.elements) ? file.elements : [],
    appState: pickSceneSettings(file.appState),
    files: file.files ?? {},
  };
}

export function serializeExcalidraw(
  elements: readonly unknown[],
  appState: Record<string, unknown> | undefined,
  files: Record<string, unknown> | undefined,
): string {
  const file: ExcalidrawFile = {
    type: "excalidraw",
    version: 2,
    source: SOURCE,
    elements: [...elements],
    appState: pickSceneSettings(appState),
    files: files ?? {},
  };
  return JSON.stringify(file);
}
