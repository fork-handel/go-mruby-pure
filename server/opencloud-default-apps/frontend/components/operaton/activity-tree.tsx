import { ChevronDown, ChevronRight } from "lucide-react"
import { useState } from "react"

import { Badge } from "@/components/reui/badge"

export type ActivityNode = {
  id: string
  activityId: string
  name: string
  type: string
  incidents: number
  children: ActivityNode[]
}

function Node({
  node,
  depth,
  selected,
  onSelect,
}: {
  node: ActivityNode
  depth: number
  selected: string | null
  onSelect: (activityId: string) => void
}) {
  const [open, setOpen] = useState(true),
    hasChildren = node.children.length > 0,
    isSelected = selected === node.activityId

  return (
    <li>
      <div
        className={`flex items-center gap-1 rounded-sm px-1 py-0.5 text-sm ${
          isSelected ? "bg-accent" : "hover:bg-accent/50"
        }`}
        style={{ paddingInlineStart: `${depth * 0.75 + 0.25}rem` }}
      >
        {hasChildren ? (
          <button
            type="button"
            onClick={() => setOpen(!open)}
            className="text-muted-foreground hover:text-foreground"
            aria-label={open ? "Collapse" : "Expand"}
          >
            {open ? (
              <ChevronDown className="size-3.5" />
            ) : (
              <ChevronRight className="size-3.5" />
            )}
          </button>
        ) : (
          <span className="size-3.5" />
        )}

        <button
          type="button"
          onClick={() => onSelect(node.activityId)}
          className="min-w-0 flex-1 truncate text-start"
        >
          {node.name || node.activityId}
        </button>

        {node.incidents > 0 && (
          <Badge variant="destructive-light">{node.incidents}</Badge>
        )}
      </div>

      {hasChildren && open && (
        <ul>
          {node.children.map((child) => (
            <Node
              key={child.id}
              node={child}
              depth={depth + 1}
              selected={selected}
              onSelect={onSelect}
            />
          ))}
        </ul>
      )}
    </li>
  )
}

export default function ActivityTree({
  root,
  selected,
  onSelect,
}: {
  root: ActivityNode | null
  selected: string | null
  onSelect: (activityId: string) => void
}) {
  if (!root) {
    return (
      <p className="text-muted-foreground p-4 text-sm">
        No running activities — this instance has finished or not started yet.
      </p>
    )
  }

  return (
    <ul className="p-2">
      <Node node={root} depth={0} selected={selected} onSelect={onSelect} />
    </ul>
  )
}
