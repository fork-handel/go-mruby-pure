import { useEffect, useState } from "react"
import {
  MonitorIcon,
  MoonIcon,
  PaletteIcon,
  SettingsIcon,
  SunIcon,
} from "lucide-react"

import { cn } from "@/lib/utils"
import { useTheme } from "@/components/theme-provider"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { SidebarMenuButton } from "@/components/ui/sidebar"

import { ReloadButton } from "./reload-button"

const THEMES = [
  {
    value: "light",
    label: "Light",
    icon: <SunIcon className="size-3.5" aria-hidden="true" />,
  },
  {
    value: "dark",
    label: "Dark",
    icon: <MoonIcon className="size-3.5" aria-hidden="true" />,
  },
  {
    value: "system",
    label: "System",
    icon: <MonitorIcon className="size-3.5" aria-hidden="true" />,
  },
] as const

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

export function NavSettings() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <SidebarMenuButton size="rail" aria-label="Settings">
            <SettingsIcon aria-hidden="true" />
            <div className="line-clamp-2 w-full text-center">Settings</div>
          </SidebarMenuButton>
        }
      />

      <DropdownMenuContent
        side="right"
        align="end"
        sideOffset={8}
        className="w-56"
      >
        <DropdownMenuGroup>
          <ReloadButton />
        </DropdownMenuGroup>

        <DropdownMenuSeparator />

        <DropdownMenuGroup>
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
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
