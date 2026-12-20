import { useState } from "react"
import { Badge } from "@/components/reui/badge"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
} from "@/components/ui/sidebar"
import { type SecondaryNavItem, type SecondaryNavSection } from "./data"
import { PlusIcon, ChevronRightIcon } from "lucide-react"

function ItemBadge({ item }: { item: SecondaryNavItem }) {
  if (!item.badge) return null

  return (
    <SidebarMenuBadge>
      <Badge variant={item.badgeVariant ?? "outline"} size="sm">
        {item.badge}
      </Badge>
    </SidebarMenuBadge>
  )
}

function LeafItem({
  item,
  activeItem,
  onItemChange,
}: {
  item: SecondaryNavItem
  activeItem: string
  onItemChange: (id: string) => void
}) {
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        isActive={activeItem === item.id}
        onClick={() => onItemChange(item.id)}
        className="h-8.5 px-2.5 text-sm font-normal"
      >
        {item.icon}
        <span>{item.label}</span>
        <ItemBadge item={item} />
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}

function SectionHeader({
  section,
  open,
  onToggle,
}: {
  section: SecondaryNavSection
  open: boolean
  onToggle: () => void
}) {
  if (!section.title) return null

  if (section.headerAction === "plus") {
    return (
      <SidebarGroupLabel className="text-muted-foreground justify-between px-2.5 text-xs font-normal">
        <span>{section.title}</span>
        <div className="flex items-center gap-0.5">
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label={`Create ${section.title}`}
            onClick={(event) => {
              event.stopPropagation()
              // customize: open the create workspace/community flow
            }}
            className="text-muted-foreground hover:text-foreground"
          >
            <PlusIcon className="size-3.5" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label={`${open ? "Collapse" : "Expand"} ${section.title}`}
            aria-expanded={open}
            onClick={onToggle}
            className="text-muted-foreground hover:text-foreground"
          >
            <ChevronRightIcon className={cn(
                                    "size-3.5 opacity-70 transition-transform duration-200",
                                    open && "rotate-90"
                                  )} aria-hidden="true" />
          </Button>
        </div>
      </SidebarGroupLabel>
    )
  }

  if (section.collapsible) {
    return (
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className="text-muted-foreground hover:text-foreground flex h-8 w-full items-center px-2.5 text-xs font-normal outline-hidden transition-colors"
      >
        <span>{section.title}</span>
        <ChevronRightIcon className={cn(
                        "ms-auto size-3.5 opacity-70 transition-transform duration-200",
                        open && "rotate-90"
                      )} aria-hidden="true" />
      </button>
    )
  }

  return (
    <SidebarGroupLabel className="text-muted-foreground px-2.5 text-xs font-normal">
      {section.title}
    </SidebarGroupLabel>
  )
}

function Section({
  section,
  activeItem,
  onItemChange,
}: {
  section: SecondaryNavSection
  activeItem: string
  onItemChange: (id: string) => void
}) {
  const [open, setOpen] = useState(section.defaultOpen ?? true)
  const isOpen = section.collapsible ? open : true

  return (
    <SidebarGroup className="px-2.5 py-0">
      <SectionHeader
        section={section}
        open={isOpen}
        onToggle={() => setOpen((value) => !value)}
      />
      {isOpen && (
        <SidebarGroupContent>
          <SidebarMenu className="gap-0.5">
            {section.items.map((item) => (
              <LeafItem
                key={item.id}
                item={item}
                activeItem={activeItem}
                onItemChange={onItemChange}
              />
            ))}
          </SidebarMenu>
        </SidebarGroupContent>
      )}
    </SidebarGroup>
  )
}

export function InnerSidebarNav({
  sections,
  activeItem,
  onItemChange,
}: {
  sections: SecondaryNavSection[]
  activeItem: string
  onItemChange: (id: string) => void
}) {
  return (
    <nav className="flex flex-col py-2.5">
      {sections.map((section, index) => (
        <div key={section.id}>
          {index > 0 && <SidebarSeparator className="my-2.5" />}
          <Section
            section={section}
            activeItem={activeItem}
            onItemChange={onItemChange}
          />
        </div>
      ))}
    </nav>
  )
}