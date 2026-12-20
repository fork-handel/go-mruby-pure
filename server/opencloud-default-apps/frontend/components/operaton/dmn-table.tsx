import { useEffect, useRef, useState } from "react"

import { Spinner } from "@/components/ui/spinner"

import "dmn-js/dist/assets/diagram-js.css"
import "dmn-js/dist/assets/dmn-js-shared.css"
import "dmn-js/dist/assets/dmn-js-drd.css"
import "dmn-js/dist/assets/dmn-js-decision-table.css"
import "dmn-js/dist/assets/dmn-js-literal-expression.css"
import "dmn-js/dist/assets/dmn-font/css/dmn.css"

export default function DmnTable({
  xml,
  decisionKey,
  className,
}: {
  xml: string
  decisionKey?: string
  className?: string
}) {
  const container = useRef<HTMLDivElement>(null),
    viewer = useRef<unknown>(null),
    [ready, setReady] = useState(false),
    [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let disposed = false
    let instance: { destroy: () => void } | null = null

    void (async () => {
      const { default: DmnViewer } = await import("dmn-js/lib/Viewer")
      if (disposed || !container.current) return

      instance = new DmnViewer({ container: container.current })
      viewer.current = instance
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
    const v = viewer.current as {
      importXML: (xml: string) => Promise<unknown>
      getActiveViewer: () => { get: (name: string) => unknown } | undefined
      getViews: () => { type: string; element: { id: string } }[]
      open: (view: unknown) => Promise<unknown>
    }

    void (async () => {
      try {
        await v.importXML(xml)
        if (stale) return
        setError(null)

        if (decisionKey) {
          const view = v
            .getViews()
            .find((candidate) => candidate.element?.id === decisionKey && candidate.type !== "drd")
          if (view) {
            await v.open(view)
            if (stale) return
          }
        }

        const active = v.getActiveViewer?.()
        const canvas = active?.get("canvas") as
          | { zoom: (a: string, b?: string) => void }
          | undefined
        canvas?.zoom("fit-viewport", "auto")
      } catch (e) {
        if (!stale) setError(e instanceof Error ? e.message : String(e))
      }
    })()

    return () => {
      stale = true
    }
  }, [ready, xml, decisionKey])

  return (
    <div className={`relative min-h-64 ${className ?? ""}`}>
      <div ref={container} className="h-full" />
      {!ready && !error && (
        <div className="text-muted-foreground absolute inset-0 flex items-center justify-center gap-2 text-sm">
          <Spinner /> Loading decision
        </div>
      )}
      {error && (
        <div className="text-destructive absolute inset-0 flex items-center justify-center p-6 text-sm">
          Could not render this DMN: {error}
        </div>
      )}
    </div>
  )
}
