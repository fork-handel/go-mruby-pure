import { useId, useState } from "react"
import { cn } from "cn"

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { useInnerSidebar } from "./inner-sidebar"
import { NavUser } from "./nav-user"
import { WorkspaceSwitcher } from "./workspace-switcher"
import { PanelRightIcon, SearchIcon, ClipboardListIcon, PlusIcon } from "lucide-react"

function SecondaryHeader() {
  const { isOpen, toggle } = useInnerSidebar()

  return (
    <div className="border-border flex h-full w-auto shrink-0 items-center gap-2 border-r px-3 md:w-(--sidebar-width-inner) md:justify-between md:px-5">
      <div className="hidden min-w-0 sm:block">
        <WorkspaceSwitcher />
      </div>
      <SidebarTrigger className="sm:hidden" />
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label="Toggle secondary sidebar"
        aria-pressed={isOpen}
        onClick={toggle}
        className="text-muted-foreground hover:text-foreground hidden md:inline-flex"
      >
        <PanelRightIcon className={cn(
                          "size-4 transition-transform duration-200",
                          isOpen && "rotate-180"
                        )} aria-hidden="true" />
      </Button>
    </div>
  )
}

/**
 * Search that never disappears, it just changes shape: a full field at lg, a
 * narrower one down to sm, and an icon button that opens the same search in a
 * dialog below that. One `query` backs all three, so the term survives the
 * transition between surfaces.
 */
function HeaderSearch() {
  const [query, setQuery] = useState("")
  const [open, setOpen] = useState(false)
  const searchInputId = useId()

  const searchIcon = (
    <SearchIcon className="size-4" aria-hidden="true" />
  )

  return (
    <>
      {/* sm and up: a real field, narrower until the header can afford w-40 */}
      <div className="relative hidden sm:block">
        <SearchIcon className="text-muted-foreground pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2" aria-hidden="true" />
        <Input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search"
          aria-label="Search"
          className="w-28 ps-9 lg:w-40"
        />
      </div>

      {/* below sm: the same search, one tap away */}
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="sm:hidden"
        aria-label="Search"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        {searchIcon}
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogHeader className="sr-only">
          <DialogTitle>Search</DialogTitle>
          <DialogDescription>Search updates and reports.</DialogDescription>
        </DialogHeader>
        <DialogContent className="max-w-md px-4 py-2 **:data-[slot=dialog-close]:top-3 **:data-[slot=dialog-close]:right-3 **:data-[slot=dialog-close]:opacity-60">
          <div className="relative flex items-center gap-3">
            <span className="text-muted-foreground pointer-events-none select-none">
              {searchIcon}
            </span>
            <Input
              id={searchInputId}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="h-10 border-none p-0 shadow-none outline-none focus-visible:ring-0"
              autoFocus
              placeholder="Type to search..."
              aria-label="Search"
            />
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}

export function AppHeader() {
  return (
    <header className="bg-background/95 border-border sticky top-0 z-50 flex h-(--header-height) w-full items-center border-b backdrop-blur-sm">
      <SecondaryHeader />

      <div className="flex min-w-0 flex-1 items-center gap-2 px-4">
        <Breadcrumb>
          <BreadcrumbList className="gap-1">
            <BreadcrumbItem>
              <BreadcrumbLink
                href="#"
                className="text-muted-foreground text-sm"
              >
                Home
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator className="text-xs opacity-60">
              /
            </BreadcrumbSeparator>
            <BreadcrumbItem>
              <BreadcrumbPage className="text-foreground text-sm">
                Updates
              </BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </div>

      <nav className="flex shrink-0 items-center gap-2 px-4">
        <HeaderSearch />
        <Button variant="outline" className="hidden md:inline-flex">
          <ClipboardListIcon aria-hidden="true" />
          Reports
        </Button>
        <Button type="button">
          <PlusIcon aria-hidden="true" />
          Add
        </Button>
        <NavUser side="bottom" align="end" />
      </nav>
    </header>
  )
}