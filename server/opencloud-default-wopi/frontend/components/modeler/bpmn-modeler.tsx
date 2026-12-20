import { useEffect, useRef, useState } from "react"

import type { ModelerProps } from "@/components/modeler/types"

/**
 * The BPMN modeler, as the desktop one builds it
 * (client/src/app/tabs/bpmn/modeler/BpmnModeler.js): camunda-bpmn-js's platform Modeler, with
 * the Camunda moddle re-pointed at Operaton's namespace.
 *
 * The moddle extensions are the part that matters and the part that is easy to get wrong. The
 * key stays `camunda`, because the platform modules upstream address these types as `camunda:*`
 * internally; only the URI changes, to `http://operaton.org/schema/1.0/bpmn`. Rename the key
 * and the properties panel silently stops writing half its fields.
 *
 * Loaded by dynamic import, so the ~2MB of modeler is not in the entry bundle -- a session that
 * opened a DMN never downloads it.
 */
export default function BpmnModeler({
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
      const [{ default: Modeler }, { default: addExporter }, moddle, modelerModdle] =
        await Promise.all([
          import("camunda-bpmn-js/lib/camunda-platform/Modeler"),
          import("@bpmn-io/add-exporter"),
          import("@/moddle/operaton-bpmn-moddle"),
          import("@/moddle/operaton-bpmn-modeler-moddle.json"),
        ])

      if (disposed || !canvas.current) return

      const instance = new Modeler({
        container: canvas.current,
        propertiesPanel: { parent: panel.current },
        additionalModules: [addExporter],
        // What ends up in the `exporter` attribute of anything saved from here.
        exporter: { name: "Operaton Modeler (WOPI)", version: __MODELER_VERSION__ },
        moddleExtensions: {
          modeler: modelerModdle.default ?? modelerModdle,
          camunda: moddle.default,
        },
        keyboard: { bindTo: document },
      })

      modeler = instance

      try {
        await instance.importXML(contents)
        if (disposed) return

        instance.get("canvas").zoom("fit-viewport", "auto")
      } catch (error) {
        if (!disposed) onError?.(error instanceof Error ? error.message : String(error))
        return
      }

      // Everything the user does lands in the command stack, including a drag that moved
      // nothing back to where it started -- which is why "dirty" here is "touched", and the
      // page compares bytes before it decides a save is worth making.
      instance.on("commandStack.changed", onChange)

      // There is no read-only mode on a Modeler, and swapping in a Viewer would mean a second
      // bundle for the same file. Nothing can reach the canvas to change it, the palette and
      // the properties panel are hidden, and the save route refuses the write in any case.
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
    // Built once per open file. A re-import on every change would cost the undo stack, the
    // selection and the viewport, which is the whole reason the handle is imperative.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="flex h-full min-h-0">
      <div ref={canvas} className="modeler-canvas min-w-0 flex-1" />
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
