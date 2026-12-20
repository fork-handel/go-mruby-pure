export type LayerKind = "text" | "image" | "shape";
export type Animation = "none" | "fade" | "slide-up" | "scale-in" | "spring-in";

export type Layer = {
  id: string;
  kind: LayerKind;
  name: string;
  from: number;
  durationInFrames: number;
  x: number;
  y: number;
  animation: Animation;
  text: string;
  fontSize: number;
  fontWeight: number;
  color: string;
  src: string;
  width: number;
  height: number;
  shape: "rect" | "circle" | "triangle";
  fill: string;
  radius: number;
};

export type VideoDocument = {
  version: 1;
  width: number;
  height: number;
  fps: number;
  durationInFrames: number;
  background: string;
  layers: Layer[];
};

let idCounter = 0;

export function nextId(): string {
  idCounter += 1;
  return `layer-${idCounter}-${Math.random().toString(36).slice(2, 8)}`;
}

export function defaultLayer(kind: LayerKind): Layer {
  return {
    id: nextId(),
    kind,
    name: kind === "text" ? "Text" : kind === "image" ? "Image" : "Shape",
    from: 0,
    durationInFrames: 90,
    x: 0,
    y: 0,
    animation: "fade",
    text: "Hello Remotion",
    fontSize: 96,
    fontWeight: 700,
    color: "#ffffff",
    src: "",
    width: 480,
    height: 270,
    shape: "rect",
    fill: "#4f8cff",
    radius: 24,
  };
}

export function defaultDocument(): VideoDocument {
  return {
    version: 1,
    width: 1920,
    height: 1080,
    fps: 30,
    durationInFrames: 150,
    background: "#0b1021",
    layers: [defaultLayer("text")],
  };
}

function num(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

export function int(value: unknown, fallback: number): number {
  return Math.round(num(value, fallback));
}

function str<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}

function parseLayer(raw: Record<string, unknown>): Layer {
  const kind = str(raw.kind, ["text", "image", "shape"] as const, "text");
  const base = defaultLayer(kind);

  return {
    ...base,
    id: typeof raw.id === "string" ? raw.id : base.id,
    name: typeof raw.name === "string" ? raw.name : base.name,
    from: Math.max(0, int(raw.from, base.from)),
    durationInFrames: Math.max(1, int(raw.durationInFrames, base.durationInFrames)),
    x: num(raw.x, base.x),
    y: num(raw.y, base.y),
    animation: str(raw.animation, ["none", "fade", "slide-up", "scale-in", "spring-in"] as const, base.animation),
    text: typeof raw.text === "string" ? raw.text : base.text,
    fontSize: num(raw.fontSize, base.fontSize),
    fontWeight: num(raw.fontWeight, base.fontWeight),
    color: typeof raw.color === "string" ? raw.color : base.color,
    src: typeof raw.src === "string" ? raw.src : base.src,
    width: num(raw.width, base.width),
    height: num(raw.height, base.height),
    shape: str(raw.shape, ["rect", "circle", "triangle"] as const, base.shape),
    fill: typeof raw.fill === "string" ? raw.fill : base.fill,
    radius: num(raw.radius, base.radius),
  };
}

export function parseDocument(content: string): VideoDocument {
  if (content.trim() === "") {
    return defaultDocument();
  }

  const fallback = defaultDocument();
  let raw: Record<string, unknown>;

  try {
    raw = JSON.parse(content) as Record<string, unknown>;
  } catch {
    return fallback;
  }

  if (raw === null || typeof raw !== "object") {
    return fallback;
  }

  const layers = Array.isArray(raw.layers)
    ? raw.layers
        .filter((l): l is Record<string, unknown> => l !== null && typeof l === "object")
        .map(parseLayer)
    : fallback.layers;

  return {
    version: 1,
    width: Math.max(16, int(raw.width, fallback.width)),
    height: Math.max(16, int(raw.height, fallback.height)),
    fps: Math.max(1, num(raw.fps, fallback.fps)),
    durationInFrames: Math.max(1, int(raw.durationInFrames, fallback.durationInFrames)),
    background: typeof raw.background === "string" ? raw.background : fallback.background,
    layers,
  };
}

export function serializeDocument(doc: VideoDocument): string {
  return JSON.stringify(doc, null, 2);
}
