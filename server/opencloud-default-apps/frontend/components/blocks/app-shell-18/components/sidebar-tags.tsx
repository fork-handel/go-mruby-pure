import { useState } from "react"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
} from "@/components/ui/sidebar"
import { AddTagDialog } from "./add-tag"
import { TAG_DOT, TAGS, type Tag, type TagColor } from "./data"
import { PlusIcon } from "lucide-react"

export function SidebarTags() {
  const [tags, setTags] = useState<Tag[]>(TAGS)
  const [open, setOpen] = useState(false)

  const createTag = ({ label, color }: { label: string; color: TagColor }) => {
    setTags((prev) => [
      ...prev,
      { id: `tag-${prev.length + 1}-${label}`, label, color },
    ])
  }

  return (
    <SidebarGroup className="group-data-[collapsible=icon]:hidden">
      <SidebarGroupLabel>Tags</SidebarGroupLabel>
      <SidebarGroupContent className="overflow-hidden">
        <div className="flex w-[calc(var(--sidebar-width)-2rem)] shrink-0 flex-wrap gap-1.5 px-2 pt-1">
          {tags.map((tag) => (
            <Button
              key={tag.id}
              type="button"
              variant="outline"
              size="sm"
              className="gap-1.5 font-normal"
            >
              <span
                aria-hidden="true"
                className={cn(
                  "size-1.5 shrink-0 rounded-full",
                  TAG_DOT[tag.color]
                )}
              />
              {tag.label}
            </Button>
          ))}

          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-1.5 font-normal"
            onClick={() => setOpen(true)}
          >
            <PlusIcon aria-hidden="true" />
            Add Tag
          </Button>
        </div>
      </SidebarGroupContent>

      <AddTagDialog open={open} onOpenChange={setOpen} onCreate={createTag} />
    </SidebarGroup>
  )
}