import { useState } from "react"
import { cn } from "@/lib/utils"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

import { CALENDAR_COLOR_OPTIONS, type CalendarCategory } from "./data"

const FORM_ID = "calendar-form"

export interface CalendarDialogState {
  mode: "create" | "edit"
  calendar?: CalendarCategory
}

export function CalendarDialog({
  state,
  onOpenChange,
  onSubmit,
}: {
  state: CalendarDialogState | null
  onOpenChange: (open: boolean) => void
  onSubmit: (values: { name: string; color: string }) => void
}) {
  return (
    <Dialog open={state !== null} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        {state && (
          <CalendarForm
            key={state.calendar?.id ?? "new"}
            state={state}
            onSubmit={onSubmit}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function CalendarForm({
  state,
  onSubmit,
}: {
  state: CalendarDialogState
  onSubmit: (values: { name: string; color: string }) => void
}) {
  const isEdit = state.mode === "edit"
  const [name, setName] = useState(state.calendar?.name ?? "")
  const [color, setColor] = useState(
    state.calendar?.color ?? CALENDAR_COLOR_OPTIONS[0].value
  )

  return (
    <>
      <DialogHeader>
        <DialogTitle>{isEdit ? "Edit calendar" : "New calendar"}</DialogTitle>
        <DialogDescription>
          {isEdit
            ? "Rename this calendar or change its color."
            : "Name your calendar and choose a color."}
        </DialogDescription>
      </DialogHeader>

      <form
        id={FORM_ID}
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault()
          const trimmed = name.trim()
          if (trimmed) onSubmit({ name: trimmed, color })
        }}
      >
        <Field className="gap-1.5">
          <FieldLabel htmlFor="calendar-name">Name</FieldLabel>
          <Input
            id="calendar-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="e.g. Side projects"
            autoComplete="off"
            autoFocus
          />
        </Field>

        <Field className="gap-2.5">
          <FieldLabel>Color</FieldLabel>
          <div
            role="group"
            aria-label="Calendar color"
            className="flex flex-wrap gap-2"
          >
            {CALENDAR_COLOR_OPTIONS.map((option) => {
              const selected = color === option.value
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={selected}
                  aria-label={option.name}
                  onClick={() => setColor(option.value)}
                  className={cn(
                    "ring-offset-background focus-visible:ring-ring size-6 rounded-full transition outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
                    selected && "ring-ring ring-2 ring-offset-2"
                  )}
                  style={{ backgroundColor: option.value }}
                />
              )
            })}
          </div>
        </Field>
      </form>

      <DialogFooter>
        <DialogClose render={<Button type="button" variant="outline" />}>
          Cancel
        </DialogClose>
        <Button type="submit" form={FORM_ID} disabled={!name.trim()}>
          {isEdit ? "Save" : "Create"}
        </Button>
      </DialogFooter>
    </>
  )
}