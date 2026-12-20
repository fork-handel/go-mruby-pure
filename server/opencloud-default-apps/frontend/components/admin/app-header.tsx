import { Link, usePage } from "@inertiajs/react"
import { ChevronLeftIcon, ChevronRightIcon, ExternalLinkIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { SidebarTrigger } from "@/components/ui/sidebar"
import type { ReactNode } from "react"

import type { Mail } from "./data"
import { useShellSlotFilled, useShellSlotRef } from "./slots"

const ACTION_ICONS: Record<string, ReactNode> = {
  "chevron-left": <ChevronLeftIcon aria-hidden="true" />,
  "chevron-right": <ChevronRightIcon aria-hidden="true" />,
  "external-link": <ExternalLinkIcon aria-hidden="true" />,
}

type HeaderAction = {
  label: string
  href: string
  icon?: string
  external?: boolean
  disabled?: boolean
  iconOnly?: boolean
}

type SidebarList = {
  title: string
  selectedId?: string
  items: Mail[]
  headerActions?: HeaderAction[]
}

export function AppHeader() {
  const list = usePage<{ sidebarList?: SidebarList }>().props.sidebarList
  const slot = useShellSlotRef("header")
  const filled = useShellSlotFilled("header")

  const selected = list?.items.find((mail) => mail.id === list.selectedId) ?? list?.items[0]

  const actions = list?.headerActions?.map((action) => (
    <Button
      key={action.label}
      variant={action.iconOnly ? "ghost" : "secondary"}
      size={action.iconOnly ? "icon-sm" : "sm"}
      nativeButton={action.disabled}
      aria-label={action.label}
      className={action.iconOnly ? "text-muted-foreground shrink-0" : "gap-1.5"}
      disabled={action.disabled}
      render={
        action.disabled ? undefined : action.external ? (
          <a href={action.href} target="_blank" rel="noreferrer" />
        ) : (
          <Link href={action.href} />
        )
      }
    >
      {action.icon && ACTION_ICONS[action.icon]}
      {!action.iconOnly && <span className="max-sm:hidden">{action.label}</span>}
    </Button>
  ))

  const empty = !filled && !list

  return (
    <header
      className={cn(
        "border-border flex h-(--header-height) min-w-0 shrink-0 items-center gap-1 border-b px-2 py-1.5",
        "sm:gap-1.5 sm:px-4",
        empty && "md:hidden"
      )}
    >
      {/* The one control the shell always owns: the panel is off-canvas on a
          phone and this is what brings it back. */}
      <SidebarTrigger className="shrink-0 md:hidden" />

      {/* The slot. Always mounted -- a portal needs its target to exist before
          the page can fill it -- and the fallback below is what shows until
          something does. */}
      <div
        ref={slot}
        data-slot="shell-header"
        className={cn("flex min-w-0 flex-1 items-center gap-2", !filled && "hidden")}
      />

      {!filled && (
        <>
          <h3 className="text-foreground w-0 flex-1 truncate text-sm leading-snug font-semibold">
            {selected?.subject ?? list?.title}
          </h3>

          {actions && (
            <div
              role="toolbar"
              aria-label="Page actions"
              className="ml-auto flex shrink-0 items-center gap-0.5"
            >
              {actions}
            </div>
          )}
        </>
      )}
    </header>
  )
}
