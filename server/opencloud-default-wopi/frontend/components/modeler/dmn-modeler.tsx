import { useEffect, useRef, useState } from "react"

import type { ModelerProps } from "@/components/modeler/types"

/**
 * The DMN modeler: camunda-dmn-js's CamundaPlatformModeler, with the Camunda moddle re-pointed
 * at `http://operaton.org/schema/1.0/dmn`, as client/src/app/tabs/dmn/modeler/DmnModeler.js
 * builds it.
 *
 * A DMN file is several editors at once -- the DRD, and a decision table or literal expression
 * per decision -- and the bundle switches between them itself. Each view has its own properties
 * panel parent, so the panel is configured once and follows the active view.
 */
export default function DmnModeler({
  contents,
  editable,
  onChange,
  onReady,
  onError,
}: ModelerProps) {
  const canvas = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let disposed = false
    let modeler: { destroy: () => void } | null = null

    void (async () => {
      const [{ CamundaPlatformModeler }, moddle, modelerModdle] = await Promise.all([
        import("camunda-dmn-js"),
        import("@/moddle/operaton-dmn-moddle"),
        import("@/moddle/operaton-dmn-modeler-moddle.json"),
      ])

      if (disposed || !canvas.current) return

      const shared = {
        propertiesPanel: { parent: panel.current },
        moddleExtensions: {
          modeler: modelerModdle.default ?? modelerModdle,
          camunda: moddle.default,
        },
      }

      const instance = new CamundaPlatformModeler({
        container: canvas.current,
        exporter: { name: "Operaton Modeler (WOPI)", version: __MODELER_VERSION__ },
        // Every view type takes the same panel and the same moddle; the bundle hands each one
        // its own options object rather than inheriting.
        drd: shared,
        decisionTable: shared,
        literalExpression: shared,
        boxedExpression: shared,
      })

      modeler = instance

      try {
        await instance.importXML(contents)
        if (disposed) return

        instance.getActiveViewer()?.get("canvas")?.zoom("fit-viewport", "auto")
      } catch (error) {
        if (!disposed) onError?.(error instanceof Error ? error.message : String(error))
        return
      }

      // `views.changed` fires when the user opens a decision, which is navigation rather than
      // an edit; only the command stack of whichever view is active means the file changed.
      instance.on("commandStack.changed", onChange)

      if (!editable) {
        canvas.current.classList.add("pointer-events-none")
      }

      onReady?.({
        export: async () => {
          const { xml } = await instance.saveXML({ format: true })
          return xml as string
        },
      })

      setLoading(false)
    })()

    return () => {
      disposed = true
      modeler?.destroy()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="flex h-full min-h-0">
      <div ref={canvas} className="modeler-canvas min-w-0 flex-1 overflow-auto" />
      <div
        ref={panel}
        className="border-border w-[320px] shrink-0 overflow-y-auto border-l"
        hidden={!editable}
      />
      {loading && (
        <div className="text-muted-foreground absolute inset-0 flex items-center justify-center text-sm">
          Loading the modeler
        </div>
      )}
    </div>
  )
}
