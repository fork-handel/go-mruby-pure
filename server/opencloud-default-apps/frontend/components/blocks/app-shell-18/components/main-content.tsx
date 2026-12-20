"use client"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Kbd } from "@/components/ui/kbd"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { useAiAssistant } from "./ai-assistant"
import { SearchIcon, SparklesIcon } from "lucide-react"

// The center surface is intentionally a set of placeholder blocks - an app-shell
// block ships the chrome (sidebar + assistant + header), not a finished page.
export function MainContent() {
  const { open, toggle } = useAiAssistant()

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Header */}
      <div className="flex h-(--header-height) items-center justify-between gap-3 border-b px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-2">
          <SidebarTrigger className="-ms-1.5 hidden md:inline-flex" />
          <h1 className="text-base font-semibold">All Tasks</h1>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative hidden sm:block">
            <SearchIcon className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2" aria-hidden="true" />
            <Input
              type="search"
              placeholder="Search tasks"
              aria-label="Search tasks"
              className="h-8 w-44 pl-8 lg:w-56"
            />
            <Kbd className="absolute top-1/2 right-2 -translate-y-1/2">⌘K</Kbd>
          </div>

          <Button
            variant={open ? "secondary" : "outline"}
            size="sm"
            onClick={toggle}
            aria-pressed={open}
            className="hidden gap-1.5 md:inline-flex"
          >
            <SparklesIcon className="size-4" aria-hidden="true" />
            Assistant
          </Button>
        </div>
      </div>

      {/* Placeholder blocks */}
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4 sm:p-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="bg-muted/40 border-border/60 aspect-video rounded-xl border border-dashed" />
          <div className="bg-muted/40 border-border/60 aspect-video rounded-xl border border-dashed" />
          <div className="bg-muted/40 border-border/60 aspect-video rounded-xl border border-dashed" />
        </div>
        <div className="bg-muted/40 border-border/60 min-h-64 flex-1 rounded-xl border border-dashed" />
      </div>
    </div>
  )
}