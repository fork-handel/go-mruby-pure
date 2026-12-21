export const DEFAULT_DRAWIO_URL = "https://embed.diagrams.net";
export const DEFAULT_DRAWIO_THEME = "minimal";

export function drawioIframeSource(url: string, theme: string, isReadOnly: boolean) {
  const query = new URLSearchParams({
    embed: "1",
    chrome: isReadOnly ? "0" : "1",
    picker: "0",
    stealth: "1",
    spin: "1",
    proto: "json",
    ui: theme,
  }).toString();
  return `${url}?${query}`;
}

export function drawioOrigin(url: string) {
  const parsed = new URL(url);
  const base = `${parsed.protocol}//${parsed.hostname}`;
  return parsed.port ? `${base}:${parsed.port}` : base;
}
