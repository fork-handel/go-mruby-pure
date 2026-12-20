import { useState } from "react"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { TOOLBAR_ITEMS } from "./data"
import { MenuIcon, FilterIcon, EyeIcon, MessageSquareIcon, SearchIcon } from "lucide-react"

interface WorkspaceToolbarProps {
  activeView: string
  onViewChange: (view: string) => void
}

export function WorkspaceToolbar({
  activeView,
  onViewChange,
}: WorkspaceToolbarProps) {
  const [activeAction, setActiveAction] = useState<string | null>("search")
  const activeItem =
    TOOLBAR_ITEMS.find((item) => item.id === activeView) ?? TOOLBAR_ITEMS[0]

  return (
    <div className="bg-background border-border flex min-h-(--toolbar-height) shrink-0 items-stretch justify-between gap-2 border-b px-4">
      <Tabs
        value={activeView}
        onValueChange={onViewChange}
        className="hidden md:flex md:items-stretch"
      >
        <TabsList variant="line" className="h-full gap-1 py-0!">
          {TOOLBAR_ITEMS.map((item) => (
            <TabsTrigger
              key={item.id}
              value={item.id}
              className="h-full! flex-none gap-2 px-3 after:-bottom-px!"
            >
              {item.icon}
              <span>{item.label}</span>
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="outline"
              size="sm"
              className="self-center md:hidden"
            />
          }
        >
          <MenuIcon aria-hidden="true" />
          {activeItem.label}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-44">
          {TOOLBAR_ITEMS.map((item) => (
            <DropdownMenuItem
              key={item.id}
              onClick={() => onViewChange(item.id)}
            >
              {item.icon}
              {item.label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      <div className="ml-auto flex items-center gap-1">
        <Button
          type="button"
          variant={activeAction === "sort" ? "secondary" : "outline"}
          onClick={() =>
            setActiveAction((current) => (current === "sort" ? null : "sort"))
          }
        >
          <FilterIcon aria-hidden="true" />
          Sort
        </Button>
        <Button
          type="button"
          variant={activeAction === "view" ? "secondary" : "outline"}
          className="hidden sm:inline-flex"
          onClick={() =>
            setActiveAction((current) => (current === "view" ? null : "view"))
          }
        >
          <EyeIcon aria-hidden="true" />
          View
        </Button>
        <Button
          type="button"
          variant={activeAction === "filter" ? "secondary" : "outline"}
          className="hidden lg:inline-flex"
          onClick={() =>
            setActiveAction((current) =>
              current === "filter" ? null : "filter"
            )
          }
        >
          <MessageSquareIcon aria-hidden="true" />
          Filter
        </Button>
        <Button
          type="button"
          variant={activeAction === "search" ? "secondary" : "outline"}
          size="icon"
          aria-label="Search workspace"
          aria-pressed={activeAction === "search"}
          onClick={() =>
            setActiveAction((current) =>
              current === "search" ? null : "search"
            )
          }
        >
          <SearchIcon aria-hidden="true" />
        </Button>
      </div>
    </div>
  )
}