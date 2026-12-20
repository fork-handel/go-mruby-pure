import "@/styles/application.css"

import { createInertiaApp } from "@inertiajs/react"
import { createRoot } from "react-dom/client"
import { Toaster, toast } from "sonner"

import { pageKey, pages } from "@/lib/pages"

/**
 * No app channel and no token handling, unlike the /_apps shells.
 *
 * A WOPI client is framed by the host's own web client, which does not pair with it, and the
 * credential it was opened with never reaches this side -- an action URL spent it server-side
 * and handed down a session id instead. So there is nothing here but Inertia.
 */

/** The host decides the colour scheme it frames us in; we follow the system until it says. */
function followSystem() {
  const dark = window.matchMedia("(prefers-color-scheme: dark)")
  const apply = () => document.documentElement.classList.toggle("dark", dark.matches)

  apply()
  dark.addEventListener("change", apply)
}

followSystem()

const layoutsFor = (name: string) => {
  const segments = name.split("/")
  segments.pop()
  return segments
    .map((_, index) => [...segments.slice(0, index), "_layout"].join("/"))
    .concat([...segments, "_layout"].join("/"))
    .filter((layout) => layout in pages)
}

createInertiaApp({
  resolve: async (name) => {
    const key = pageKey(name)
    const page = pages[key]
    if (!page) throw new Error(`No __END__ template in app/(wopi)/${name}.rb`)
    const module = await page()

    const layouts = await Promise.all(
      layoutsFor(key).map(async (layout) => (await pages[layout]!()).default),
    )

    if (layouts.length && module.default.layout === undefined) {
      module.default.layout = (child: React.ReactNode) =>
        layouts.reduceRight((inner, Layout) => <Layout>{inner}</Layout>, child)
    }

    return module.default
  },
  setup: ({ el, App, props }) =>
    createRoot(el!).render(
      <>
        <App {...props} />
        <Toaster position="bottom-right" closeButton />
      </>,
    ),
})

// A save that fails is the one thing the user must not miss: their changes are still in the
// canvas and still unsaved, and a silent failure reads as a successful save.
window.addEventListener("unhandledrejection", (event) => {
  console.error("modeler: unhandled", event.reason)
  toast.error("Something went wrong", {
    description: event.reason instanceof Error ? event.reason.message : undefined,
  })
})
