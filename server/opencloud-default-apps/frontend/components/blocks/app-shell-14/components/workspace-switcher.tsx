import { useState, type ReactNode } from "react"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { TEAMS, type Team } from "./data"
import { ChevronsUpDownIcon, CheckIcon, PlusIcon } from "lucide-react"

// Colorful workspace mark - the icon stays white over the brand color even when
// the dropdown row is highlighted.
function WorkspaceBadge({
  icon,
  className,
}: {
  icon: ReactNode
  className: string
}) {
  return (
    <span
      data-slot="workspace-badge"
      className={cn(
        "flex size-6 shrink-0 items-center justify-center rounded-md text-white! [&_*]:text-white! [&_svg]:size-3.5 [&_svg]:text-white! [&_svg_*]:text-white!",
        className
      )}
      aria-hidden="true"
    >
      {icon}
    </span>
  )
}

// Workspace switcher adapted from the reviewed app-shell-1 pattern: a labelled
// list of workspaces plus a "New Workspace" action, reskinned to the colorful
// brand marks used across this shell.
export function WorkspaceSwitcher() {
  const [active, setActive] = useState<Team>(TEAMS[0])

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="sm"
            aria-label="Switch workspace"
            className="text-foreground -ms-1.5 h-8 gap-2 px-1.5"
          />
        }
      >
        <WorkspaceBadge icon={active.icon} className={active.color} />
        <span className="min-w-0 truncate text-sm font-medium">
          {active.name}
        </span>
        <ChevronsUpDownIcon className="size-3.5 shrink-0 opacity-60" aria-hidden="true" />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="start" sideOffset={6} className="w-60">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Workspaces</DropdownMenuLabel>
          <DropdownMenuGroup>
            {TEAMS.map((team) => (
              <DropdownMenuItem
                key={team.id}
                onClick={() => setActive(team)}
                className="[&_[data-slot=workspace-badge]]:text-white! [&_[data-slot=workspace-badge]_*]:text-white!"
              >
                <WorkspaceBadge icon={team.icon} className={team.color} />
                <div className="flex min-w-0 flex-col">
                  <span className="truncate text-sm font-medium">
                    {team.name}
                  </span>
                  <span className="text-muted-foreground truncate text-xs">
                    {team.members} members
                  </span>
                </div>
                {active.id === team.id && (
                  <CheckIcon className="text-primary ms-auto size-4" aria-hidden="true" />
                )}
              </DropdownMenuItem>
            ))}
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem>
            <span className="border-input text-muted-foreground flex size-6 shrink-0 items-center justify-center rounded-md border border-dashed">
              <PlusIcon className="size-3.5" aria-hidden="true" />
            </span>
            <div className="flex flex-col items-start">
              <span className="text-sm font-medium">New Workspace</span>
              <span className="text-muted-foreground text-xs">
                Collaborate with others.
              </span>
            </div>
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}