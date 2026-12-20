/** Which editor a file gets. Decided server-side, by parsing it, exactly as the desktop
 *  modeler's TabsProvider does. */
export type Kind = "bpmn" | "dmn" | "form"

/** Why a session stopped being able to write. Null while it still can. */
export type Trouble = "conflict" | "expired" | null

/** One open file, as the session route hands it down. No access token: it stays server-side. */
export type Document = {
  id: string
  kind: Kind
  contents: string
  action: string
  editable: boolean
  file: { name: string; size: number | null; version: string | null }
  user: string | null
}

/**
 * The host's lock, as the heartbeat reports it. An `always` prop server-side, so every visit
 * carries the current one -- including the partial reload the poll makes, which asks for this
 * and nothing else.
 */
export type Lease = {
  held: boolean
  writable: boolean
  trouble: Trouble
  /** Milliseconds until the lock is next re-acquired, or null when none is held. */
  refreshIn: number | null
}

/**
 * What every editor exposes to the page around it.
 *
 * `export` rather than a controlled `value`: a modeler owns its own document and re-importing
 * on every keystroke would throw away selection, undo history and viewport. The page asks for
 * the bytes when it is about to save, and otherwise only listens for `onChange`.
 */
export type ModelerHandle = {
  export: () => Promise<string>
}

export type ModelerProps = {
  contents: string
  editable: boolean
  onChange: () => void
  onReady?: (handle: ModelerHandle) => void
  onError?: (message: string) => void
}
