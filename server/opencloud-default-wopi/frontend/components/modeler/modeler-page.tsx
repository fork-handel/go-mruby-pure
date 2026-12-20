import { lazy, Suspense, useState } from "react"
import { AlertTriangle, Check, Eye, Loader2, Lock, LockOpen, Save } from "lucide-react"

import type { Document, Kind, Lease } from "@/components/modeler/types"
import { useDocument, type SaveState } from "@/components/modeler/use-document"

const EDITORS: Record<Kind, ReturnType<typeof lazy>> = {
  bpmn: lazy(() => import("@/components/modeler/bpmn-modeler")),
  dmn: lazy(() => import("@/components/modeler/dmn-modeler")),
  form: lazy(() => import("@/components/modeler/form-editor")),
}

const LABELS: Record<Kind, string> = { bpmn: "BPMN", dmn: "DMN", form: "Form" }

/**
 * One open file, in the editor its contents chose.
 *
 * The chrome is deliberately thin. This renders inside a frame the host owns, with the host's
 * own header above it carrying the file name and the close button, so a second full header
 * here would be the same information twice -- what is left is the part the host cannot know:
 * whether what is on screen has reached the file yet, and whether it still can.
 */
export default function ModelerPage({
  document: open,
  lease,
}: {
  document: Document
  lease: Lease
}) {
  const { state, version, save, changed, ready } = useDocument(open, lease)
  const [error, setError] = useState<string | null>(null)
  const Editor = EDITORS[open.kind]

  if (error) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 p-10 text-center">
        <AlertTriangle className="text-destructive size-6" />
        <p className="text-sm font-medium">{open.file.name} could not be opened</p>
        <p className="text-muted-foreground max-w-prose text-sm">{error}</p>
      </div>
    )
  }

  // The lease can take writing away after the page loaded, so the editor follows it rather
  // than the prop it opened with.
  const editable = open.editable && lease.writable

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="border-border flex h-10 shrink-0 items-center gap-3 border-b px-3 text-xs">
        <span className="bg-muted text-muted-foreground rounded px-1.5 py-0.5 font-medium">
          {LABELS[open.kind]}
        </span>

        <span className="truncate font-medium">{open.file.name}</span>

        {!editable && (
          <span className="text-muted-foreground flex items-center gap-1">
            <Eye className="size-3.5" />
            {open.editable ? "Read only now" : "Read only"}
          </span>
        )}

        <div className="ml-auto flex items-center gap-3">
          <LockState lease={lease} editable={open.editable} />
          <SaveState state={state} version={version} editable={editable} />

          {editable && (
            <button
              type="button"
              onClick={() => void save()}
              disabled={state === "saving"}
              className="bg-primary text-primary-foreground flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium disabled:opacity-60"
            >
              <Save className="size-3.5" /> Save
            </button>
          )}
        </div>
      </header>

      <main className="relative min-h-0 flex-1">
        <Suspense
          fallback={
            <div className="text-muted-foreground flex h-full items-center justify-center text-sm">
              Loading the modeler
            </div>
          }
        >
          <Editor
            contents={open.contents}
            editable={editable}
            onChange={changed}
            onReady={ready}
            onError={setError}
          />
        </Suspense>
      </main>
    </div>
  )
}

/**
 * Whether the host's lock is ours. Shown only when it matters: a viewer never takes one, and
 * saying "locked" to someone who cannot edit anyway is noise.
 */
function LockState({ lease, editable }: { lease: Lease; editable: boolean }) {
  if (!editable) return null

  if (lease.trouble === "conflict") {
    return (
      <span className="text-destructive flex items-center gap-1" title="Another editor holds it">
        <Lock className="size-3.5" /> Locked elsewhere
      </span>
    )
  }

  if (lease.trouble === "expired") {
    return (
      <span className="text-destructive flex items-center gap-1">
        <AlertTriangle className="size-3.5" /> Session expired
      </span>
    )
  }

  if (!lease.held) {
    return (
      <span className="text-muted-foreground flex items-center gap-1" title="Not locked">
        <LockOpen className="size-3.5" />
      </span>
    )
  }

  return null
}

function SaveState({
  state,
  version,
  editable,
}: {
  state: SaveState
  version: string | null
  editable: boolean
}) {
  if (!editable) return null

  if (state === "saving") {
    return (
      <span className="text-muted-foreground flex items-center gap-1">
        <Loader2 className="size-3.5 animate-spin" /> Saving
      </span>
    )
  }

  if (state === "failed") {
    return (
      <span className="text-destructive flex items-center gap-1">
        <AlertTriangle className="size-3.5" /> Not saved
      </span>
    )
  }

  if (state === "dirty") {
    return <span className="text-muted-foreground">Unsaved changes</span>
  }

  return (
    <span className="text-muted-foreground flex items-center gap-1" title={version ?? undefined}>
      <Check className="size-3.5" /> Saved
    </span>
  )
}
