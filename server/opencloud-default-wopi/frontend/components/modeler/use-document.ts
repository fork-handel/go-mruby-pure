import { useCallback, useEffect, useRef, useState } from "react"
import { router, useHttp, usePoll } from "@inertiajs/react"
import { toast } from "sonner"

import type { Document, Lease, ModelerHandle, Trouble } from "@/components/modeler/types"

/** How long after the last change an unprompted save goes out. */
const AUTOSAVE_MS = 3000

/**
 * How often the lock heartbeat ticks. The server decides whether a refresh is actually due
 * (LOCK_REFRESH, 15 minutes by default, as coolwsd's storage.wopi.locking.refresh), so this
 * only has to tick often enough that the decision gets made in time.
 */
const HEARTBEAT_MS = 60_000

export type SaveState = "clean" | "dirty" | "saving" | "failed"

type SaveResponse = {
  saved: boolean
  version?: string | null
  reason?: string
  lock?: string | null
  trouble?: Trouble
}

/** A refusal, as `onHttpException` sees it: the parsed body plus the status it came with. */
type Refusal = { status: number; body: SaveResponse | null }

/**
 * Everything around the editor that is not the editor: when the file is dirty, when it gets
 * written back, and whether this session still holds the host's lock.
 *
 * Saving goes through this client's own session route, never straight at the host: the WOPISrc
 * and the access token are server-side, and so is the lock. All the browser has is a session id.
 *
 * Dirtiness is measured in bytes, not in events. bpmn-js fires `commandStack.changed` for a
 * drag that put an element back where it started, and a save that rewrites a file with the
 * bytes it already had still takes a version on the host.
 */
export function useDocument(open: Document, lease: Lease) {
  const handle = useRef<ModelerHandle | null>(null)
  const saved = useRef(open.contents)
  const pending = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [state, setState] = useState<SaveState>("clean")
  const [version, setVersion] = useState(open.file.version)

  /**
   * Inertia's helper for an endpoint that answers JSON rather than a page object. Worth having
   * over a bare fetch for what it already does: one in-flight request at a time with an
   * AbortController, `processing`, and a 422 parsed into `errors` rather than thrown.
   *
   * The body comes from this data through `transform`, not from the call -- `submit` reads the
   * hook's own data ref, so the contents are injected per save below.
   */
  const http = useHttp<{ contents: string }, SaveResponse>({ contents: "" })

  /**
   * The lock heartbeat: a partial reload of this page asking for the `lease` prop alone, which
   * the server answers by re-acquiring the host's lock if it is due. The diagram prop is not in
   * `only`, so the file itself is never re-sent.
   *
   * `background: "continue"` is the one option here that is not a default and must not be.
   * Inertia throttles a poll to every tenth tick while the tab is hidden, and a hidden tab is
   * exactly when a lease still has to be renewed -- someone who leaves the diagram open in a
   * background tab must not come back to a file another editor has taken.
   *
   * `mode: "rest"` so a slow host cannot stack refreshes, and the poll is destroyed on unmount,
   * which is what lets the host's lease lapse for a tab that went away.
   */
  usePoll(
    HEARTBEAT_MS,
    { only: ["lease"] },
    { background: "continue", mode: "rest", autoStart: open.editable },
  )

  const save = useCallback(async () => {
    if (!handle.current || !open.editable) return

    const contents = await handle.current.export()
    if (contents === saved.current) {
      setState("clean")
      return
    }

    setState("saving")

    // Applied to the hook's data at submit time, which is how the bytes reach the body.
    http.transform(() => ({ contents }))

    // A box rather than a local, because what fills it is the callback below and what reads it
    // is the catch: one assignment the compiler cannot see from the other.
    const refused: { at: Refusal | null } = { at: null }

    try {
      const answered = await http.put(`${window.location.pathname}/contents`, {
        onHttpException: (response) => {
          // Everything but a 422 arrives here and then throws. The body is the only place the
          // reason lives, and it is still a raw string at this point.
          let body: SaveResponse | null = null
          try {
            body = JSON.parse(response.data) as SaveResponse
          } catch {
            body = null
          }

          refused.at = { status: response.status, body }
        },
      })

      // A 422 resolves rather than throwing, with `errors` filled in; there is nothing to save
      // and nothing the user can do about the bytes, so it is reported like any other refusal.
      if (!answered?.saved) {
        setState("failed")
        toast.error("Could not save", {
          description: http.errors.contents ?? "The file was rejected.",
        })
        return
      }

      saved.current = contents
      setVersion(answered.version ?? null)
      setState("clean")
    } catch {
      setState("failed")

      // A conflict is the one failure the user can act on: someone else holds the host's lock,
      // and the work is still here to save once they let go.
      const refusal = refused.at
      toast.error(
        refusal?.status === 409 ? "Someone else is editing this file" : "Could not save",
        {
          description:
            refusal?.body?.reason ??
            (refusal ? `The host answered ${refusal.status}.` : "The request never completed."),
        },
      )
    }
  }, [http, open.editable])

  const changed = useCallback(() => {
    setState((current) => (current === "saving" ? current : "dirty"))

    if (pending.current) clearTimeout(pending.current)
    pending.current = setTimeout(() => void save(), AUTOSAVE_MS)
  }, [save])

  const ready = useCallback((instance: ModelerHandle) => {
    handle.current = instance
  }, [])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
        // The browser's own save dialog on a framed editor is never what was meant.
        event.preventDefault()
        if (pending.current) clearTimeout(pending.current)
        void save()
      }
    }

    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [save])

  // Losing the lock mid-session is worth interrupting for: the editor stays on screen, so
  // without this someone would keep working on a file they can no longer write. No duration,
  // and one id, so it stays up and does not stack on every heartbeat.
  useEffect(() => {
    if (lease.trouble === "conflict") {
      toast.error("The lock on this file was taken", {
        id: "lease",
        description: "Someone else is editing it, so your changes cannot be saved.",
        duration: Infinity,
      })
    }

    if (lease.trouble === "expired") {
      toast.error("This session has expired", {
        id: "lease",
        description: "Close the file and open it again to keep editing.",
        duration: Infinity,
      })
    }
  }, [lease.trouble])

  // Unsaved work in a frame disappears without a trace when the tab or the host's own view
  // closes, and the autosave may be mid-wait.
  useEffect(() => {
    const unsaved = () => state === "dirty" || state === "saving" || state === "failed"

    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (unsaved()) event.preventDefault()
    }

    // Releasing the host's lock on the way out rather than leaving it to lapse. `keepalive` is
    // the point: an ordinary request dies with the page and this one has to outlive it. If it
    // never arrives, the heartbeat stopping is the fallback.
    const onPageHide = () => {
      if (!unsaved()) {
        void fetch(window.location.pathname, { method: "DELETE", keepalive: true })
      }
    }

    window.addEventListener("beforeunload", onBeforeUnload)
    window.addEventListener("pagehide", onPageHide)
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload)
      window.removeEventListener("pagehide", onPageHide)
    }
  }, [state])

  /**
   * Collabora's Reset_Access_Token contract, as far as it applies here.
   *
   * There, the host posts a fresh token in and the browser forwards it to coolwsd over the
   * WebSocket. Ours never crosses into the frame, so the message carries nothing we need: it
   * only means "the host has a new token for this file", and a reload is what picks it up --
   * the session is re-opened server-side with whatever the host now holds.
   */
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.source !== window.parent) return
      if (event.data?.MessageId !== "Reset_Access_Token") return

      router.reload({ only: ["lease"] })
    }

    window.addEventListener("message", onMessage)
    return () => window.removeEventListener("message", onMessage)
  }, [])

  useEffect(() => () => void (pending.current && clearTimeout(pending.current)), [])

  return { state, version, save, changed, ready, processing: http.processing }
}
