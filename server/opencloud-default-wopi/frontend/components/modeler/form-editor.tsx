import { useEffect, useRef, useState } from "react"

import type { ModelerProps } from "@/components/modeler/types"

/**
 * The form editor: @bpmn-io/form-js's FormEditor, which is what the desktop modeler's form tab
 * wraps (it adds a playground around it; this is the editor on its own).
 *
 * A form is JSON rather than XML, so there is no moddle and no namespace to re-point -- the
 * `executionPlatform` field in the schema is what marks it as Operaton's, and the template the
 * server seeds a new file with already carries it.
 */
export default function FormEditor({
  contents,
  editable,
  onChange,
  onReady,
  onError,
}: ModelerProps) {
  const host = useRef<HTMLDivElement>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let disposed = false
    let editor: { destroy: () => void } | null = null

    void (async () => {
      const { FormEditor: Editor } = await import("@bpmn-io/form-js-editor")

      if (disposed || !host.current) return

      const instance = new Editor({ container: host.current })
      editor = instance

      try {
        await instance.importSchema(JSON.parse(contents))
      } catch (error) {
        // A form that will not parse is a form that will not import, and the two failures read
        // the same to the user: this file is not one we can open.
        if (!disposed) onError?.(error instanceof Error ? error.message : String(error))
        return
      }

      if (disposed) return

      instance.on("changed", onChange)

      if (!editable) {
        host.current.classList.add("pointer-events-none")
      }

      onReady?.({
        // Two spaces, which is how form-js itself writes a schema, so a file saved here does
        // not come back as one enormous diff against one the desktop modeler wrote.
        export: async () => `${JSON.stringify(instance.getSchema(), null, 2)}\n`,
      })

      setLoading(false)
    })()

    return () => {
      disposed = true
      editor?.destroy()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="relative h-full min-h-0">
      <div ref={host} className="modeler-canvas h-full" />
      {loading && (
        <div className="text-muted-foreground absolute inset-0 flex items-center justify-center text-sm">
          Loading the form editor
        </div>
      )}
    </div>
  )
}
