import { useEffect, useState } from "react"
import { cn } from "cn"
import { useTheme } from "next-themes"

import {
  Avatar,
  AvatarBadge,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"
import { USER } from "./data"
import { SunIcon, MoonIcon, MonitorIcon, UserIcon, SettingsIcon, ListChecksIcon, CircleCheckIcon, PaletteIcon, LifeBuoyIcon, LogOutIcon, ChevronsUpDownIcon } from "lucide-react"

// ── Theme toggle ──

const THEMES = [
  {
    value: "light",
    label: "Light",
    icon: (
      <SunIcon className="size-3.5" aria-hidden="true" />
    ),
  },
  {
    value: "dark",
    label: "Dark",
    icon: (
      <MoonIcon className="size-3.5" aria-hidden="true" />
    ),
  },
  {
    value: "system",
    label: "System",
    icon: (
      <MonitorIcon className="size-3.5" aria-hidden="true" />
    ),
  },
]

function ThemeSegmentedToggle() {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  const currentTheme = mounted ? (theme ?? "system") : "system"

  return (
    <div
      role="radiogroup"
      aria-label="Theme"
      className="bg-muted/60 inline-flex items-center gap-0.5 rounded-full p-0.5"
    >
      {THEMES.map(({ value, label, icon }) => {
        const isActive = currentTheme === value
        return (
          <Button
            key={value}
            type="button"
            role="radio"
            aria-checked={isActive}
            aria-label={label}
            variant="ghost"
            size="icon-xs"
            onClick={() => setTheme(value)}
            className={cn(
              "rounded-full",
              isActive
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {icon}
          </Button>
        )
      })}
    </div>
  )
}

// ── Menu sections ──

function UserMenuHeader() {
  return (
    <DropdownMenuLabel className="flex items-center gap-2.5 py-2">
      <Avatar className="size-8">
        <AvatarImage src={USER.avatar} alt={USER.name} />
        <AvatarFallback>{USER.initials}</AvatarFallback>
      </Avatar>
      <div className="flex min-w-0 flex-col">
        <span className="text-foreground text-sm font-semibold">
          {USER.name}
        </span>
        <span className="text-muted-foreground truncate text-xs font-normal">
          {USER.email}
        </span>
      </div>
    </DropdownMenuLabel>
  )
}

function UserMenuAccount() {
  return (
    <DropdownMenuGroup>
      <DropdownMenuItem>
        <UserIcon aria-hidden="true" />
        Profile
        <DropdownMenuShortcut>⇧⌘P</DropdownMenuShortcut>
      </DropdownMenuItem>
      <DropdownMenuItem>
        <SettingsIcon aria-hidden="true" />
        Preferences
      </DropdownMenuItem>
    </DropdownMenuGroup>
  )
}

function UserMenuTasks() {
  return (
    <DropdownMenuGroup>
      <DropdownMenuItem>
        <ListChecksIcon aria-hidden="true" />
        My Tasks
      </DropdownMenuItem>
      <DropdownMenuItem>
        <CircleCheckIcon aria-hidden="true" />
        Completed
      </DropdownMenuItem>
    </DropdownMenuGroup>
  )
}

function UserMenuTheme() {
  return (
    <DropdownMenuGroup>
      {/* The swatches set a value in place, so the menu outlives the click. */}
      <DropdownMenuItem
        closeOnClick={false}
        className="cursor-default focus:bg-transparent!"
      >
        <PaletteIcon aria-hidden="true" />
        Theme
        <div className="ml-auto">
          <ThemeSegmentedToggle />
        </div>
      </DropdownMenuItem>
    </DropdownMenuGroup>
  )
}

function UserMenuContent() {
  const { isMobile } = useSidebar()

  return (
    <DropdownMenuContent
      side={isMobile ? "top" : "right"}
      align="end"
      sideOffset={8}
      className="w-60"
    >
      <DropdownMenuGroup>
        <UserMenuHeader />
        <DropdownMenuSeparator />
        <UserMenuAccount />
        <DropdownMenuSeparator />
        <UserMenuTasks />
        <DropdownMenuSeparator />
        <DropdownMenuItem>
          <LifeBuoyIcon aria-hidden="true" />
          Help & Support
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <UserMenuTheme />
        <DropdownMenuSeparator />
        <DropdownMenuItem>
          <LogOutIcon aria-hidden="true" />
          Sign Out
          <DropdownMenuShortcut>⇧⌘Q</DropdownMenuShortcut>
        </DropdownMenuItem>
      </DropdownMenuGroup>
    </DropdownMenuContent>
  )
}

// ── Nav user ──

export function NavUser() {
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton
                size="lg"
                aria-label="Open user menu"
                className="group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0!"
              />
            }
          >
            <Avatar className="size-7 shrink-0">
              <AvatarImage src={USER.avatar} alt={USER.name} />
              <AvatarFallback>{USER.initials}</AvatarFallback>
              <AvatarBadge className="bg-success ring-background -end-0.5 -top-0.5 bottom-auto size-2" />
            </Avatar>
            <div className="grid flex-1 text-left leading-tight group-data-[collapsible=icon]:hidden">
              <span className="truncate text-sm font-semibold">
                {USER.name}
              </span>
              <span className="text-muted-foreground truncate text-xs">
                {USER.email}
              </span>
            </div>
            <ChevronsUpDownIcon className="ml-auto size-4 shrink-0 opacity-50 group-data-[collapsible=icon]:hidden" aria-hidden="true" />
          </DropdownMenuTrigger>

          <UserMenuContent />
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}