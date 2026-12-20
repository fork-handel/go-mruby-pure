import { Link, router, usePage } from "@inertiajs/react"
import type { ReactNode } from "react"

import {
  Bug,
  Container,
  Gauge,
  Inbox,
  KanbanSquare,
  KeyRound,
  ListChecks,
  Mails,
  MessagesSquare,
  Rocket,
  ShieldAlert,
  Stethoscope,
  Table2,
  Tags,
  Ticket,
  TimerReset,
  Users,
  Workflow,
} from "lucide-react"

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Separator } from "@/components/ui/separator"

import { cn } from "@/lib/utils"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"

import type { Mail } from "./data"
import { Logo } from "./logo"
import { MailList } from "./mail-list"
import { NavSettings } from "./nav-settings"
import { useShellSlotRef } from "./slots"


function SidebarRailToggle() {
  const { state, toggleSidebar } = useSidebar()
  const isExpanded = state === "expanded"

  return (
    <button
      type="button"
      aria-label={isExpanded ? "Collapse sidebar" : "Expand sidebar"}
      onClick={toggleSidebar}
      style={{
        left: isExpanded ? "var(--sidebar-width)" : "var(--sidebar-width-icon)",
      }}
      className={cn(
        "group/rail fixed top-1/2 z-30 flex h-12 w-7 -translate-y-1/2 cursor-pointer items-center pl-2 outline-none",
        "focus-visible:ring-ring focus-visible:ring-2 focus-visible:ring-offset-1",
        "focus-visible:rounded-sm",
        "transition-[left] duration-200 ease-linear"
      )}
    >
      <span className="flex flex-col items-center">
        <span
          aria-hidden="true"
          className={cn(
            "bg-foreground/40 block h-2 w-0.5 rounded-t-full",
            "origin-bottom transition-all duration-100 ease-linear",
            isExpanded
              ? "group-hover/rail:bg-foreground/60 group-hover/rail:rotate-40"
              : "group-hover/rail:bg-foreground/60 group-hover/rail:-rotate-40"
          )}
        />
        <span
          aria-hidden="true"
          className={cn(
            "bg-foreground/40 block h-2 w-0.5 rounded-b-full",
            "origin-top transition-all duration-100 ease-linear",
            isExpanded
              ? "group-hover/rail:bg-foreground/60 group-hover/rail:-rotate-40"
              : "group-hover/rail:bg-foreground/60 group-hover/rail:rotate-40"
          )}
        />
      </span>

      <span
        className={cn(
          "border-border bg-foreground text-background absolute left-full -ml-2 border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap shadow-xs shadow-black/5",
          "rounded-md",
          "pointer-events-none -translate-x-0.5 opacity-0 transition-all duration-200 ease-out",
          "group-hover/rail:translate-x-0 group-hover/rail:opacity-100"
        )}
      >
        {isExpanded ? "Collapse" : "Expand"}
      </span>
    </button>
  )
}


interface AppSidebarProps {
  panel: boolean
}

type NavChild = {
  id: string
  label: string
  href: string
  isActive?: boolean
  separator?: boolean
}

type SectionChild = { title?: string; href?: string; separator?: boolean }

type Section = {
  title: string
  href: string
  icon: string
  external?: boolean
  children?: SectionChild[]
}

const ICONS: Record<string, ReactNode> = {
  gauge: <Gauge aria-hidden="true" />,
  table: <Table2 aria-hidden="true" />,
  containers: <Container aria-hidden="true" />,
  inbox: <Inbox aria-hidden="true" />,
  mails: <Mails aria-hidden="true" />,
  "messages-square": <MessagesSquare aria-hidden="true" />,
  workflow: <Workflow aria-hidden="true" />,
  kanban: <KanbanSquare aria-hidden="true" />,
  "list-checks": <ListChecks aria-hidden="true" />,
  tags: <Tags aria-hidden="true" />,
  ticket: <Ticket aria-hidden="true" />,
  users: <Users aria-hidden="true" />,
  key: <KeyRound aria-hidden="true" />,
  shield: <ShieldAlert aria-hidden="true" />,
  stethoscope: <Stethoscope aria-hidden="true" />,
  timer: <TimerReset aria-hidden="true" />,
  rocket: <Rocket aria-hidden="true" />,
  bug: <Bug aria-hidden="true" />,
}

const matches = (href: string, current: string) =>
  current === href || (href !== "/" && current.startsWith(`${href}/`))

const activeHref = (sections: Section[], current: string) =>
  sections
    .filter(
      (section) =>
        !section.external &&
        (matches(section.href, current) ||
          (section.children ?? []).some(
            (child) => child.href && matches(child.href, current)
          ))
    )
    .sort((a, b) => b.href.length - a.href.length)[0]?.href

type SidebarList = {
  title: string
  selectedId?: string
  hrefPrefix: string
  items: Mail[]
}

function ChildLink({ child }: { child: NavChild }) {
  if (child.separator) {
    return <Separator className="my-1" />
  }

  return (
    <Link
      href={child.href}
      className={cn(
        "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground flex h-7 items-center rounded-sm px-2 text-xs",
        child.isActive && "bg-sidebar-accent text-sidebar-accent-foreground"
      )}
    >
      <span className="truncate font-mono">{child.label}</span>
    </Link>
  )
}

function RailLabel({ children }: { children: ReactNode }) {
  return (
    <div className="line-clamp-2 w-full text-center">{children}</div>
  )
}

export function AppSidebar({ panel }: AppSidebarProps) {
  const { isMobile, setOpen } = useSidebar()
  const slot = useShellSlotRef("sidebar")
  const page = usePage<{ admin: { sections: Section[] }; sidebarList?: SidebarList }>()
  const raw = page.props.admin.sections
  const active = activeHref(raw, page.url)
  const list = page.props.sidebarList

  const sections = raw.map((section) => ({
    id: section.href,
    label: section.title,
    href: section.href,
    icon: ICONS[section.icon],
    external: section.external,
    isActive: active === section.href,
    children: section.children?.map((child, index) => ({
      id: child.href ?? `separator-${index}`,
      label: child.title ?? "",
      href: child.href ?? "",
      isActive: page.url === child.href,
      separator: child.separator,
    })),
  }))

  return (
    <Sidebar
      collapsible="icon"
      className="overflow-hidden *:data-[sidebar=sidebar]:flex-row"
    >
      {/* h-full w-full, not min-h-full. `className` on a Sidebar lands on
          sidebar-container, so the *:data-[sidebar=sidebar] above turns
          sidebar-inner into a ROW and this div is its only child. With no width a
          lone flex item is max-content wide -- the list came out narrower than the
          sidebar. With min-h it is a floor rather than a bound, so a long list grew
          past the viewport instead of scrolling inside MailList's own
          overflow-hidden. */}
      <div className="flex h-full w-full">
        {/* ── First inner sidebar: icon navigation rail ── */}
        <Sidebar
          collapsible="none"
          className="w-[calc(var(--sidebar-width-icon)+1px)]! border-r"
        >
          {/* Logo */}
          <SidebarHeader className="flex items-center justify-center py-3">
            <Logo />
          </SidebarHeader>

          {/* Folder nav */}
          <SidebarContent className="group-data-[collapsible=icon]:overflow-y-auto!">
            <SidebarGroup className="px-1">
              <SidebarGroupContent>
                <SidebarMenu className="gap-1">
                  {sections.map((section) =>
                    section.children?.length ? (
                      <SidebarMenuItem key={section.id}>
                        <Popover>
                          <PopoverTrigger
                            render={
                              <SidebarMenuButton
                                size="rail"
                                isActive={section.isActive}
                              >
                                {section.icon}
                                <RailLabel>{section.label}</RailLabel>
                              </SidebarMenuButton>
                            }
                          />
                          <PopoverContent
                            side="right"
                            align="start"
                            sideOffset={8}
                            className="max-h-[min(24rem,calc(100svh-4rem))] w-56 gap-0.5 overflow-y-auto p-1"
                          >
                            <p className="text-muted-foreground px-2 py-1.5 text-xs font-medium">
                              {section.label}
                            </p>
                            <ChildLink
                              child={{
                                id: section.href,
                                label: "Overview",
                                href: section.href,
                                isActive: section.isActive,
                              }}
                            />
                            {section.children.map((child) => (
                              <ChildLink key={child.id} child={child} />
                            ))}
                          </PopoverContent>
                        </Popover>
                      </SidebarMenuItem>
                    ) : (
                      <SidebarMenuItem key={section.id}>
                        <SidebarMenuButton
                          size="rail"
                          isActive={section.isActive}
                          onClick={() => setOpen(true)}
                          render={
                            section.external ? (
                              <a href={section.href} target="_blank" rel="noreferrer" />
                            ) : (
                              <Link href={section.href} />
                            )
                          }
                        >
                          {section.icon}
                          <RailLabel>{section.label}</RailLabel>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    )
                  )}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>

          <SidebarFooter className="items-center gap-1 px-1">
            <NavSettings />
          </SidebarFooter>
        </Sidebar>

        {/* ── Second inner sidebar: the page's list ──
            Rows from the route go through the shell's own list; a page that
            needs more than rows renders into the slot. NO DEMO FALLBACK: with
            neither, this is not rendered and the sidebar is the rail alone. */}
        {list ? (
          <MailList
            hidden={false}
            title={list.title}
            onRefresh={() => router.reload()}
            mails={list.items}
            selectedId={list.selectedId}
            onSelect={(id) =>
              router.visit(`${list.hrefPrefix}${id}`, { preserveScroll: true })
            }
          />
        ) : (
          <div
            ref={slot}
            data-slot="shell-sidebar"
            className={cn(
              "bg-background flex min-h-0 flex-1 flex-col overflow-hidden",
              !panel && "hidden"
            )}
          />
        )}
      </div>

      {!isMobile && <SidebarRailToggle />}
    </Sidebar>
  )
}