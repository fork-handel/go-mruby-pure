"use client"

import { router, usePage } from "@inertiajs/react"
import { useEffect, useState, type ComponentType } from "react"
import { pageFor } from "@/lib/pages"

import { Dialog, DialogContent } from "@/components/ui/dialog"

export type ModalData = {
  component: string
  props: Record<string, unknown>
  url: string
}

// A modal route renders its page *under* the dialog: render_modal sends the
// background page plus a `modal` prop naming the component to put on top of
// it, loaded from the same virtual:pages map the resolver uses. `url` is where
// closing navigates back to. Lifted out of app/(tasks)' shell so both apps
// spell a modal the same way.
export function ModalHost({ className }: { className?: string }) {
  const modal = usePage<{ modal?: ModalData }>().props.modal
  const [current, setCurrent] = useState<{ name: string; component: ComponentType } | null>(null)

  useEffect(() => {
    const name = modal?.component
    if (!name || current?.name === name) return
    let alive = true
    pageFor(name)?.().then((module) => {
      if (alive) setCurrent({ name, component: module.default })
    })
    return () => {
      alive = false
    }
  }, [modal?.component, current?.name])

  if (!modal || current?.name !== modal.component) return null

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) router.visit(modal.url, { preserveScroll: true })
      }}
    >
      <DialogContent className={className}>
        <current.component {...modal.props} />
      </DialogContent>
    </Dialog>
  )
}
