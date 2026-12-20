import { useState } from "react"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

import { TAG_DOT, TAG_SWATCHES, type TagColor } from "./data"

interface AddTagDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreate: (data: { label: string; color: TagColor }) => void
}

export function AddTagDialog({
  open,
  onOpenChange,
  onCreate,
}: AddTagDialogProps) {
  const [label, setLabel] = useState("")
  const [color, setColor] = useState<TagColor>("rose")

  const submit = () => {
    if (!label.trim()) return
    onCreate({ label: label.trim(), color })
    setLabel("")
    setColor("rose")
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>New Tag</DialogTitle>
        </DialogHeader>

        <Field>
          <FieldLabel htmlFor="new-tag-label">Tag name</FieldLabel>
          <Input
            id="new-tag-label"
            value={label}
            onChange={(event) => setLabel(event.target.value)}
            placeholder="Enter a tag name"
            autoFocus
            onKeyDown={(event) => {
              if (event.key === "Enter" && label.trim()) submit()
            }}
          />
        </Field>

        <Field>
          <FieldLabel>Color</FieldLabel>
          <div className="flex flex-wrap items-center gap-2">
            {TAG_SWATCHES.map((swatch) => (
              <button
                key={swatch}
                type="button"
                aria-label={swatch}
                aria-pressed={color === swatch}
                onClick={() => setColor(swatch)}
                className={cn(
                  "ring-offset-background focus-visible:ring-ring size-6 shrink-0 rounded-full transition-shadow focus-visible:ring-2 focus-visible:outline-none",
                  TAG_DOT[swatch],
                  color === swatch && "ring-ring ring-2 ring-offset-2"
                )}
              />
            ))}
          </div>
        </Field>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={!label.trim()}>
            Add Tag
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}