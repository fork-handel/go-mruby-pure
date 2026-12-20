import { useEffect, useRef, useState } from "react"

import { Spinner } from "@/components/ui/spinner"

import "bpmn-js/dist/assets/diagram-js.css"
import "bpmn-js/dist/assets/bpmn-font/css/bpmn.css"

export type DiagramOverlay = {
  element: string
  label: string
  tone?: "default" | "incident"
}

export default function BpmnDiagram({
  xml,
  overlays = [],
  selected,
  onSelect,
  className,
}: {
  xml: string
  overlays?: DiagramOverlay[]
  selected?: string | null
  onSelect?: (elementId: string | null) => void
  className?: string
}) {
  const container = useRef<HTMLDivElement>(null),
    viewer = useRef<{ [key: string]: never } | null>(null),
    [error, setError] = useState<string | null>(null),
    [ready, setReady] = useState(false),
    [imported, setImported] = useState(0)

  useEffect(() => {
    let disposed = false
    let instance: { destroy: () => void } | null = null

    void (async () => {
      const [{ default: NavigatedViewer }, { default: OutlineModule }] =
        await Promise.all([
          import("bpmn-js/lib/NavigatedViewer"),
          import("bpmn-js/lib/features/outline"),
        ])
      if (disposed || !container.current) return

      instance = new NavigatedViewer({
        container: container.current,
        additionalModules: [OutlineModule],
      })
      viewer.current = instance as never
      setReady(true)
    })()

    return () => {
      disposed = true
      instance?.destroy()
      viewer.current = null
    }
  }, [])

  useEffect(() => {
    if (!ready || !viewer.current || !xml) return
    let stale = false
    const v = viewer.current as unknown as {
      importXML: (xml: string) => Promise<unknown>
      get: (name: string) => unknown
    }

    void (async () => {
      try {
        await v.importXML(xml)
        if (stale) return
        setError(null)
        const canvas = v.get("canvas") as { zoom: (a: string, b?: string) => void }
        canvas.zoom("fit-viewport", "auto")
        setImported((n) => n + 1)
      } catch (e) {
        if (!stale) setError(e instanceof Error ? e.message : String(e))
      }
    })()

    return () => {
      stale = true
    }
  }, [ready, xml])

  useEffect(() => {
    if (!ready || !imported || !viewer.current || error) return
    const v = viewer.current as unknown as { get: (name: string) => unknown }

    const overlayApi = v.get("overlays") as {
      clear: () => void
      add: (element: string, o: unknown) => void
    }
    const canvas = v.get("canvas") as {
      addMarker: (e: string, m: string) => void
      removeMarker: (e: string, m: string) => void
    }

    overlayApi.clear()
    for (const overlay of overlays) {
      try {
        overlayApi.add(overlay.element, {
          position: { bottom: 0, right: 0 },
          html: `<span class="bpmn-badge${
            overlay.tone === "incident" ? " bpmn-badge-incident" : ""
          }">${overlay.label}</span>`,
        })
      } catch {
      }
    }

    if (selected) {
      try {
        canvas.addMarker(selected, "bpmn-selected")
      } catch {
      }
      return () => {
        try {
          canvas.removeMarker(selected, "bpmn-selected")
        } catch {
        }
      }
    }
  }, [ready, imported, error, overlays, selected])

  useEffect(() => {
    if (!ready || !viewer.current || !onSelect) return
    const v = viewer.current as unknown as { get: (name: string) => unknown }
    const bus = v.get("eventBus") as {
      on: (e: string, cb: (event: { element: { id: string; type: string } }) => void) => void
      off: (e: string, cb: (event: never) => void) => void
    }

    const handler = (event: { element: { id: string; type: string } }) => {
      onSelect(event.element.type === "bpmn:Process" ? null : event.element.id)
    }
    bus.on("element.click", handler)
    return () => bus.off("element.click", handler as never)
  }, [ready, onSelect])

  return (
    <div className={`relative min-h-64 ${className ?? ""}`}>
      <div ref={container} className="absolute inset-0" />
      {!ready && !error && (
        <div className="text-muted-foreground absolute inset-0 flex items-center justify-center gap-2 text-sm">
          <Spinner /> Loading diagram
        </div>
      )}
      {error && (
        <div className="text-destructive absolute inset-0 flex items-center justify-center p-6 text-sm">
          Could not render this BPMN: {error}
        </div>
      )}
    </div>
  )
}
