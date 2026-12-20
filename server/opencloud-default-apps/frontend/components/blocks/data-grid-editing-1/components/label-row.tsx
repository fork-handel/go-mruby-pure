"use client"

import { useState } from "react"
import {
  SortableItem,
  SortableItemHandle,
} from "@/components/reui/sortable"
import { cn } from "cn"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item"
import { type LabelRecord } from "./data"
import { GripVerticalIcon, TagIcon, PencilIcon, Trash2Icon } from "lucide-react"

export type LabelRowAction = "edit" | "delete"

type LabelRowProps = {
  /**
   * The row's sort key. `Sortable` matches its active id against the `value` of
   * its direct children, so this has to live here, not only on `SortableItem`.
   */
  value: string
  label: LabelRecord
  onAction: (action: LabelRowAction, label: LabelRecord) => void
  className?: string
}

export function LabelRow({ value, label, onAction, className }: LabelRowProps) {
  const [deleteOpen, setDeleteOpen] = useState(false)

  const handleDeleteConfirm = () => {
    onAction("delete", label)
    setDeleteOpen(false)
  }

  return (
    // dnd-kit marks the item as the draggable, but this primitive carries the
    // listeners on the handle, so the row would be a dead, nameless tab stop.
    <SortableItem
      value={value}
      className={cn("group/row", className)}
      role={undefined}
      tabIndex={-1}
    >
      {/* The carried copy is portaled to `document.body`, so the row states its
          own surface and text colour rather than inheriting the block's. */}
      <Item
        variant="outline"
        size="sm"
        className="bg-background text-foreground group-data-[dragging=false]/row:hover:bg-muted/30"
      >
        <ItemMedia>
          <SortableItemHandle
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`Reorder ${label.title}`}
              />
            }
            className="size-7 opacity-70 hover:bg-transparent hover:opacity-100"
          >
            <GripVerticalIcon aria-hidden="true" />
          </SortableItemHandle>
        </ItemMedia>

        <ItemContent className="min-w-0">
          <ItemTitle className="w-full gap-2">
            <TagIcon className="size-3.5 shrink-0" style={{ color: label.color, fill: label.color }} aria-hidden="true" />
            <span className="truncate">{label.title}</span>
          </ItemTitle>
        </ItemContent>

        <ItemActions className="gap-1">
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            aria-label={`Edit ${label.title}`}
            onClick={() => onAction("edit", label)}
          >
            <PencilIcon aria-hidden="true" />
          </Button>

          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            aria-label={`Delete ${label.title}`}
            onClick={() => setDeleteOpen(true)}
          >
            <Trash2Icon aria-hidden="true" />
          </Button>
        </ItemActions>
      </Item>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete label?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes{" "}
              <span className="text-foreground font-medium">{label.title}</span>{" "}
              from the labels list.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleDeleteConfirm}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </SortableItem>
  )
}