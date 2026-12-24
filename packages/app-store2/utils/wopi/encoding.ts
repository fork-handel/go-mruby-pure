/** A text as the file's bytes, base64: how every app of this host gives a text file back. */
export function textContent(value: string) {
  const bytes = new TextEncoder().encode(value);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return { content: btoa(bin), encoding: "base64" as const };
}

/** The text of a base64 file. */
export const decodeText = (base64: string) =>
  new TextDecoder().decode(
    Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)),
  );
