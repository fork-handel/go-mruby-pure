"use client"

import { useState } from "react"
import {
  useFileUpload,
  type FileWithPreview,
} from "@/hooks/use-file-upload"
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/reui/alert"
import { cn } from "cn"

import {
  Avatar,
  AvatarFallback,
  AvatarGroup,
  AvatarImage,
} from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxSeparator,
  ComboboxTrigger,
  ComboboxValue,
} from "@/components/ui/combobox"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Item, ItemMedia } from "@/components/ui/item"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Textarea } from "@/components/ui/textarea"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import {
  DEFAULT_PROJECT_COVER,
  PROJECT_ASSIGNEES,
  PROJECT_LABEL_OPTIONS,
  PROJECT_PRIORITY_OPTIONS,
  PROJECT_STATUS_OPTIONS,
  type ProjectAssignee,
  type ProjectLabelOption,
  type ProjectPriority,
  type ProjectPriorityOption,
  type ProjectStatus,
  type ProjectStatusOption,
} from "./data"
import { InfoIcon, CircleDotIcon, CircleIcon, PauseCircleIcon, CircleCheckIcon, CircleXIcon, MoreHorizontalIcon, TriangleAlertIcon, UsersIcon, TagIcon, UploadIcon, ImageIcon, AlertCircleIcon, FolderIcon, XIcon, PlusIcon } from "lucide-react"

interface ProjectCoverUploadProps {
  maxSize?: number
  accept?: string
  className?: string
  onImageChange?: (file: File | null) => void
}

type NoAssigneesOption = {
  id: "no-assignees"
  value: "none"
  name: string
  searchText: string
}

type AssigneeSelectionItem = NoAssigneesOption | ProjectAssignee

type EmptyLabelOption = {
  id: "no-label"
  value: "none"
  label: string
  searchText: string
}

type LabelSelectionItem = EmptyLabelOption | ProjectLabelOption

const NO_ASSIGNEES_OPTION: NoAssigneesOption = {
  id: "no-assignees",
  value: "none",
  name: "No assigned users",
  searchText: "No assigned users clear assigned remove owners empty",
}

const ASSIGNEE_SELECTION_OPTIONS: AssigneeSelectionItem[] = [
  NO_ASSIGNEES_OPTION,
  ...PROJECT_ASSIGNEES,
]

const NO_LABEL_OPTION: EmptyLabelOption = {
  id: "no-label",
  value: "none",
  label: "No labels",
  searchText: "No labels clear labels remove labels empty",
}

const LABEL_SELECTION_OPTIONS: LabelSelectionItem[] = [
  NO_LABEL_OPTION,
  ...PROJECT_LABEL_OPTIONS,
]

function isNoAssigneesOption(
  item: AssigneeSelectionItem
): item is NoAssigneesOption {
  return item.id === NO_ASSIGNEES_OPTION.id
}

function isAssigneeSelectionItemEqual(
  item: AssigneeSelectionItem,
  value: AssigneeSelectionItem
) {
  return item.id === value.id
}

function isEmptyLabelOption(
  item: LabelSelectionItem
): item is EmptyLabelOption {
  return item.id === NO_LABEL_OPTION.id
}

function isLabelSelectionItemEqual(
  item: LabelSelectionItem,
  value: LabelSelectionItem
) {
  return item.id === value.id
}

function FieldLabelHint({
  label,
  hint,
  htmlFor,
}: {
  label: string
  hint: string
  htmlFor?: string
}) {
  return (
    <div className="flex w-fit items-center gap-1.5 leading-snug">
      <FieldLabel htmlFor={htmlFor}>{label}</FieldLabel>
      <Tooltip>
        <TooltipTrigger
          render={
            <button
              type="button"
              className="text-muted-foreground hover:text-foreground focus-visible:ring-ring inline-flex size-4 shrink-0 items-center justify-center rounded-sm transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
              aria-label={`${label} help`}
            />
          }
        >
          <InfoIcon className="size-3.5" aria-hidden="true" />
        </TooltipTrigger>
        <TooltipContent side="top" className="max-w-56 text-balance">
          {hint}
        </TooltipContent>
      </Tooltip>
    </div>
  )
}

function LowPriorityIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="none"
      className={cn("size-4 shrink-0", className)}
    >
      <rect x="3" y="9" width="2.5" height="4" rx="1" fill="currentColor" />
      <rect
        x="7"
        y="6"
        width="2.5"
        height="7"
        rx="1"
        fill="currentColor"
        opacity="0.28"
      />
      <rect
        x="11"
        y="3"
        width="2.5"
        height="10"
        rx="1"
        fill="currentColor"
        opacity="0.28"
      />
    </svg>
  )
}

function MediumPriorityIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="none"
      className={cn("size-4 shrink-0", className)}
    >
      <rect x="3" y="9" width="2.5" height="4" rx="1" fill="currentColor" />
      <rect x="7" y="6" width="2.5" height="7" rx="1" fill="currentColor" />
      <rect
        x="11"
        y="3"
        width="2.5"
        height="10"
        rx="1"
        fill="currentColor"
        opacity="0.28"
      />
    </svg>
  )
}

function HighPriorityIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="none"
      className={cn("size-4 shrink-0", className)}
    >
      <rect x="3" y="9" width="2.5" height="4" rx="1" fill="currentColor" />
      <rect x="7" y="6" width="2.5" height="7" rx="1" fill="currentColor" />
      <rect x="11" y="3" width="2.5" height="10" rx="1" fill="currentColor" />
    </svg>
  )
}

function ProjectStatusGlyph({
  tone,
  className,
}: {
  tone: ProjectStatusOption["tone"]
  className?: string
}) {
  switch (tone) {
    case "backlog":
      return (
        <CircleDotIcon className={cn(
                      "text-muted-foreground/70! [&_*]:text-muted-foreground/70! size-4 shrink-0",
                      className
                    )} aria-hidden="true" />
      )
    case "planned":
      return (
        <CircleIcon className={cn(
                      "text-foreground/70! [&_*]:text-foreground/70! size-4 shrink-0",
                      className
                    )} aria-hidden="true" />
      )
    case "inProgress":
      return (
        <CircleDotIcon className={cn(
                      "size-4 shrink-0 text-sky-500! [&_*]:text-sky-500!",
                      className
                    )} aria-hidden="true" />
      )
    case "paused":
      return (
        <PauseCircleIcon className={cn(
                      "size-4 shrink-0 text-amber-500! [&_*]:text-amber-500!",
                      className
                    )} aria-hidden="true" />
      )
    case "completed":
      return (
        <CircleCheckIcon className={cn(
                      "size-4 shrink-0 text-emerald-500! [&_*]:text-emerald-500!",
                      className
                    )} aria-hidden="true" />
      )
    case "cancelled":
      return (
        <CircleXIcon className={cn(
                      "text-muted-foreground! [&_*]:text-muted-foreground! size-4 shrink-0",
                      className
                    )} aria-hidden="true" />
      )
  }
}

function ProjectStatusLabel({ status }: { status: ProjectStatusOption }) {
  return (
    <span className="flex min-w-0 items-center gap-2">
      <ProjectStatusGlyph tone={status.tone} />
      <span className="truncate">{status.label}</span>
    </span>
  )
}

function ProjectStatusField({
  value,
  onValueChange,
}: {
  value: ProjectStatus
  onValueChange: (value: ProjectStatus) => void
}) {
  const selectedStatus =
    PROJECT_STATUS_OPTIONS.find((option) => option.value === value) ??
    PROJECT_STATUS_OPTIONS[0]

  return (
    <Field className="gap-2">
      <FieldLabel>Status</FieldLabel>
      <Combobox
        items={PROJECT_STATUS_OPTIONS}
        value={selectedStatus}
        onValueChange={(nextStatus) => {
          if (nextStatus) {
            onValueChange((nextStatus as ProjectStatusOption).value)
          }
        }}
        itemToStringValue={(item: ProjectStatusOption) => item.searchText}
        autoHighlight
      >
        <ComboboxTrigger
          render={
            <Button
              type="button"
              variant="outline"
              className="w-full justify-between font-normal"
            />
          }
        >
          <ComboboxValue placeholder="Set status">
            {(selectedStatus: ProjectStatusOption | null) =>
              selectedStatus ? (
                <ProjectStatusLabel status={selectedStatus} />
              ) : (
                <span className="text-muted-foreground truncate">
                  Set status
                </span>
              )
            }
          </ComboboxValue>
        </ComboboxTrigger>

        <ComboboxContent className="max-w-(--anchor-width) min-w-(--anchor-width)">
          <ComboboxList>
            {(item: ProjectStatusOption) => (
              <ComboboxItem key={item.value} value={item}>
                <ProjectStatusLabel status={item} />
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </Field>
  )
}

function ProjectPriorityGlyph({
  tone,
  className,
}: {
  tone: ProjectPriorityOption["tone"]
  className?: string
}) {
  switch (tone) {
    case "none":
      return (
        <MoreHorizontalIcon className={cn(
                      "text-muted-foreground! [&_*]:text-muted-foreground! size-4 shrink-0",
                      className
                    )} aria-hidden="true" />
      )
    case "low":
      return (
        <LowPriorityIcon
          className={cn("text-foreground! [&_*]:text-foreground!", className)}
        />
      )
    case "medium":
      return (
        <MediumPriorityIcon
          className={cn("text-foreground! [&_*]:text-foreground!", className)}
        />
      )
    case "high":
      return (
        <HighPriorityIcon
          className={cn("text-foreground! [&_*]:text-foreground!", className)}
        />
      )
    case "urgent":
      return (
        <TriangleAlertIcon className={cn(
                      "size-4 shrink-0 text-yellow-500! [&_*]:text-yellow-500!",
                      className
                    )} aria-hidden="true" />
      )
  }
}

function ProjectPriorityLabel({
  priority,
  className,
}: {
  priority: ProjectPriorityOption
  className?: string
}) {
  const labelClassName =
    priority.tone === "urgent" ? "text-yellow-500!" : "text-foreground!"

  return (
    <span
      className={cn(
        "text-foreground! flex min-w-0 items-center gap-2",
        priority.tone === "urgent" && "text-yellow-500!",
        className
      )}
    >
      <ProjectPriorityGlyph tone={priority.tone} />
      <span className={cn("truncate", labelClassName)}>{priority.label}</span>
    </span>
  )
}

function ProjectPriorityField({
  value,
  onValueChange,
}: {
  value: ProjectPriority
  onValueChange: (value: ProjectPriority) => void
}) {
  const selectedPriority =
    PROJECT_PRIORITY_OPTIONS.find((option) => option.value === value) ??
    PROJECT_PRIORITY_OPTIONS[0]

  return (
    <Field className="gap-2">
      <FieldLabel>Priority</FieldLabel>
      <Combobox
        items={PROJECT_PRIORITY_OPTIONS}
        value={selectedPriority}
        onValueChange={(nextPriority) => {
          if (nextPriority) {
            onValueChange((nextPriority as ProjectPriorityOption).value)
          }
        }}
        itemToStringValue={(item: ProjectPriorityOption) => item.searchText}
        autoHighlight
      >
        <ComboboxTrigger
          render={
            <Button
              type="button"
              variant="outline"
              className="w-full justify-between font-normal"
            />
          }
        >
          <ComboboxValue placeholder="Set priority">
            {(selectedPriority: ProjectPriorityOption | null) =>
              selectedPriority ? (
                <ProjectPriorityLabel priority={selectedPriority} />
              ) : (
                <span className="text-muted-foreground truncate">
                  Set priority
                </span>
              )
            }
          </ComboboxValue>
        </ComboboxTrigger>

        <ComboboxContent className="max-w-(--anchor-width) min-w-(--anchor-width)">
          <ComboboxList>
            {(item: ProjectPriorityOption) => (
              <ComboboxItem key={item.value} value={item}>
                <ProjectPriorityLabel priority={item} />
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </Field>
  )
}

function UsersGlyph({ className }: { className?: string }) {
  return (
    <UsersIcon className={cn("size-4 shrink-0", className)} aria-hidden="true" />
  )
}

function ProjectAssigneeAvatar({
  assignee,
  className,
  fallbackClassName,
}: {
  assignee: ProjectAssignee
  className?: string
  fallbackClassName?: string
}) {
  return (
    <Avatar className={className}>
      <AvatarImage src={assignee.avatar} alt={assignee.name} />
      <AvatarFallback className={fallbackClassName}>
        {assignee.fallback}
      </AvatarFallback>
    </Avatar>
  )
}

function AssigneeTriggerSummary({
  selectedAssignees,
}: {
  selectedAssignees: ProjectAssignee[]
}) {
  if (!selectedAssignees.length) {
    return (
      <span className="flex min-w-0 items-center gap-2">
        <UsersGlyph className="text-muted-foreground" />
        <span className="text-muted-foreground truncate">Assign users</span>
      </span>
    )
  }

  const visibleAssignees = selectedAssignees.slice(0, 4)
  const hiddenAssigneeCount = selectedAssignees.length - visibleAssignees.length
  const selectedLabel = selectedAssignees
    .map((assignee) => assignee.name)
    .join(",")

  if (selectedAssignees.length === 1) {
    const [assignee] = selectedAssignees

    return (
      <span className="flex min-w-0 items-center gap-2">
        <ProjectAssigneeAvatar assignee={assignee} className="size-5" />
        <span className="truncate">{assignee.name}</span>
      </span>
    )
  }

  const countLabel =
    hiddenAssigneeCount > 0
      ? `+${hiddenAssigneeCount} ${
          hiddenAssigneeCount === 1 ? "user" : "users"
        }`
      : `${selectedAssignees.length} users`

  return (
    <span className="flex min-w-0 items-center gap-2">
      <span className="sr-only">Selected users: {selectedLabel}</span>
      <AvatarGroup className="-space-x-1">
        {visibleAssignees.map((assignee) => (
          <ProjectAssigneeAvatar
            key={assignee.id}
            assignee={assignee}
            className="size-5"
            fallbackClassName="text-[9px]"
          />
        ))}
      </AvatarGroup>
      <span className="truncate">{countLabel}</span>
    </span>
  )
}

function ProjectAssigneeRow({ item }: { item: AssigneeSelectionItem }) {
  if (isNoAssigneesOption(item)) {
    return (
      <span className="flex min-w-0 items-center gap-2">
        <UsersGlyph className="text-muted-foreground" />
        <span className="truncate">{item.name}</span>
      </span>
    )
  }

  return (
    <span className="flex min-w-0 items-center gap-2">
      <ProjectAssigneeAvatar assignee={item} className="size-5" />
      <span className="truncate">{item.name}</span>
    </span>
  )
}

function ProjectAssigneeCombobox({
  value,
  onValueChange,
}: {
  value: ProjectAssignee[]
  onValueChange: (assignees: ProjectAssignee[]) => void
}) {
  function handleAssigneesChange(nextItems: AssigneeSelectionItem[]) {
    if (nextItems.some(isNoAssigneesOption)) {
      onValueChange([])
      return
    }

    onValueChange(
      nextItems.filter(
        (item): item is ProjectAssignee => !isNoAssigneesOption(item)
      )
    )
  }

  return (
    <Combobox
      multiple
      items={ASSIGNEE_SELECTION_OPTIONS}
      value={value}
      onValueChange={(nextItems) =>
        handleAssigneesChange(nextItems as AssigneeSelectionItem[])
      }
      itemToStringValue={(item: AssigneeSelectionItem) =>
        isNoAssigneesOption(item) ? item.searchText : item.searchText
      }
      isItemEqualToValue={isAssigneeSelectionItemEqual}
      autoHighlight
    >
      <ComboboxTrigger
        render={
          <Button
            type="button"
            variant="outline"
            className="w-full justify-between font-normal"
          />
        }
      >
        <ComboboxValue placeholder="Assign users">
          {(selectedAssignees: ProjectAssignee[]) => (
            <AssigneeTriggerSummary
              selectedAssignees={selectedAssignees ?? []}
            />
          )}
        </ComboboxValue>
      </ComboboxTrigger>

      <ComboboxContent className="max-w-(--anchor-width) min-w-(--anchor-width)">
        <ComboboxInput
          showTrigger={false}
          placeholder="Assign users"
          className="mb-1"
        />
        <ComboboxEmpty>No teammates found.</ComboboxEmpty>
        <ComboboxList>
          <ComboboxItem
            value={NO_ASSIGNEES_OPTION}
            className="pr-3 pl-8 [&>span[aria-hidden=true]]:hidden"
          >
            <Checkbox
              aria-hidden="true"
              tabIndex={-1}
              checked={value.length === 0}
              className="[&_[data-slot=checkbox-indicator]]:text-primary-foreground! [&_[data-slot=checkbox-indicator]_*]:text-primary-foreground! pointer-events-none absolute top-1/2 left-2 -translate-y-1/2"
            />
            <ProjectAssigneeRow item={NO_ASSIGNEES_OPTION} />
          </ComboboxItem>
          <ComboboxSeparator />

          {PROJECT_ASSIGNEES.map((assignee) => (
            <ComboboxItem
              key={assignee.id}
              value={assignee}
              className="pr-3 pl-8 [&>span[aria-hidden=true]]:hidden"
            >
              <Checkbox
                aria-hidden="true"
                tabIndex={-1}
                checked={value.some((item) => item.id === assignee.id)}
                className="[&_[data-slot=checkbox-indicator]]:text-primary-foreground! [&_[data-slot=checkbox-indicator]_*]:text-primary-foreground! pointer-events-none absolute top-1/2 left-2 -translate-y-1/2"
              />
              <ProjectAssigneeRow item={assignee} />
            </ComboboxItem>
          ))}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}

function LabelDot({ label }: { label: ProjectLabelOption }) {
  return (
    <span
      aria-hidden="true"
      className={cn("size-3 shrink-0 rounded-full", label.colorClassName)}
    />
  )
}

function LabelTriggerSummary({
  selectedLabels,
}: {
  selectedLabels: ProjectLabelOption[]
}) {
  if (!selectedLabels.length) {
    return (
      <span className="flex min-w-0 items-center gap-2">
        <TagIcon className="text-muted-foreground size-4 shrink-0" aria-hidden="true" />
        <span className="text-muted-foreground truncate">Add labels</span>
      </span>
    )
  }

  const visibleLabels = selectedLabels.slice(0, 3)
  const hiddenLabelCount = selectedLabels.length - visibleLabels.length
  const selectedLabelText = selectedLabels.map((label) => label.label).join(",")

  if (selectedLabels.length === 1) {
    const [label] = selectedLabels

    return (
      <span className="flex min-w-0 items-center gap-2">
        <LabelDot label={label} />
        <span className="truncate">{label.label}</span>
      </span>
    )
  }

  return (
    <span className="flex min-w-0 items-center gap-1">
      <span className="sr-only">Selected labels: {selectedLabelText}</span>
      {visibleLabels.map((label) => (
        <LabelDot key={label.id} label={label} />
      ))}
      {hiddenLabelCount > 0 ? (
        <span className="text-muted-foreground ml-0.5 text-xs tabular-nums">
          +{hiddenLabelCount}
        </span>
      ) : null}
    </span>
  )
}

function ProjectLabelRow({ item }: { item: LabelSelectionItem }) {
  if (isEmptyLabelOption(item)) {
    return (
      <span className="flex min-w-0 items-center gap-2">
        <TagIcon className="text-muted-foreground size-4 shrink-0" aria-hidden="true" />
        <span className="truncate">{item.label}</span>
      </span>
    )
  }

  return (
    <span className="flex min-w-0 items-center gap-2">
      <LabelDot label={item} />
      <span className="truncate">{item.label}</span>
    </span>
  )
}

function ProjectLabelCombobox({
  value,
  onValueChange,
}: {
  value: ProjectLabelOption[]
  onValueChange: (labels: ProjectLabelOption[]) => void
}) {
  function handleLabelsChange(nextItems: LabelSelectionItem[]) {
    if (nextItems.some(isEmptyLabelOption)) {
      onValueChange([])
      return
    }

    onValueChange(
      nextItems.filter(
        (item): item is ProjectLabelOption => !isEmptyLabelOption(item)
      )
    )
  }

  return (
    <Combobox
      multiple
      items={LABEL_SELECTION_OPTIONS}
      value={value}
      onValueChange={(nextItems) =>
        handleLabelsChange(nextItems as LabelSelectionItem[])
      }
      itemToStringValue={(item: LabelSelectionItem) => item.searchText}
      isItemEqualToValue={isLabelSelectionItemEqual}
      autoHighlight
    >
      <ComboboxTrigger
        render={
          <Button
            type="button"
            variant="outline"
            className="w-full justify-between font-normal"
          />
        }
      >
        <ComboboxValue placeholder="Add labels">
          {(selectedLabels: ProjectLabelOption[]) => (
            <LabelTriggerSummary selectedLabels={selectedLabels ?? []} />
          )}
        </ComboboxValue>
      </ComboboxTrigger>

      <ComboboxContent className="max-w-(--anchor-width) min-w-(--anchor-width)">
        <ComboboxList>
          <ComboboxItem
            value={NO_LABEL_OPTION}
            className="pr-3 pl-8 [&>span[aria-hidden=true]]:hidden"
          >
            <Checkbox
              aria-hidden="true"
              tabIndex={-1}
              checked={value.length === 0}
              className="[&_[data-slot=checkbox-indicator]]:text-primary-foreground! [&_[data-slot=checkbox-indicator]_*]:text-primary-foreground! pointer-events-none absolute top-1/2 left-2 -translate-y-1/2"
            />
            <ProjectLabelRow item={NO_LABEL_OPTION} />
          </ComboboxItem>
          <ComboboxSeparator />

          {PROJECT_LABEL_OPTIONS.map((label) => (
            <ComboboxItem
              key={label.id}
              value={label}
              className="pr-3 pl-8 [&>span[aria-hidden=true]]:hidden"
            >
              <Checkbox
                aria-hidden="true"
                tabIndex={-1}
                checked={value.some((item) => item.id === label.id)}
                className="[&_[data-slot=checkbox-indicator]]:text-primary-foreground! [&_[data-slot=checkbox-indicator]_*]:text-primary-foreground! pointer-events-none absolute top-1/2 left-2 -translate-y-1/2"
              />
              <ProjectLabelRow item={label} />
            </ComboboxItem>
          ))}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}

function ProjectCoverUpload({
  maxSize = 5 * 1024 * 1024,
  accept = "image/*",
  className,
  onImageChange,
}: ProjectCoverUploadProps) {
  const [imageLoading, setImageLoading] = useState(true)
  const [
    { files, isDragging, errors },
    {
      handleDragEnter,
      handleDragLeave,
      handleDragOver,
      handleDrop,
      openFileDialog,
      getInputProps,
    },
  ] = useFileUpload({
    maxFiles: 1,
    maxSize,
    accept,
    multiple: false,
    initialFiles: [DEFAULT_PROJECT_COVER],
    onFilesChange: (nextFiles) => {
      const [nextFile] = nextFiles

      setImageLoading(Boolean(nextFile?.preview))
      onImageChange?.(nextFile?.file instanceof File ? nextFile.file : null)
    },
  })
  const coverImage: FileWithPreview | undefined = files[0]
  const hasImage = Boolean(coverImage?.preview)

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <div
        className={cn(
          "bg-muted relative overflow-hidden rounded-lg rounded-md transition-shadow",
          isDragging && "ring-primary/50 ring-2 ring-inset"
        )}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
      >
        <input
          {...getInputProps({ "aria-label": "Upload project cover image" })}
          className="sr-only"
        />

        {hasImage ? (
          <div className="relative aspect-[5/2] w-full">
            {imageLoading ? (
              <div className="bg-muted absolute inset-0 animate-pulse" />
            ) : null}

            <img
              src={coverImage?.preview ?? DEFAULT_PROJECT_COVER.url}
              alt="Project cover preview"
              className={cn(
                "absolute inset-0 h-full w-full",
                "h-full w-full object-cover transition-opacity duration-300",
                imageLoading ? "opacity-0" : "opacity-100"
              )}
              onLoad={() => setImageLoading(false)}
              onError={() => setImageLoading(false)}
            />

            <div className="absolute right-3 bottom-3">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                className="shadow-sm"
                onClick={openFileDialog}
              >
                <UploadIcon data-icon="inline-start" aria-hidden="true" />
                Change cover
              </Button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            className="flex aspect-[5/2] w-full flex-col items-center justify-center gap-3 text-center"
            onClick={openFileDialog}
          >
            <Item
              render={<span />}
              className="bg-background text-muted-foreground flex size-12 items-center justify-center rounded-full border p-0"
            >
              <ItemMedia variant="icon" className="size-auto">
                <ImageIcon className="size-5" aria-hidden="true" />
              </ItemMedia>
            </Item>
            <span className="flex flex-col gap-1">
              <span className="font-medium">Add a project cover</span>
              <span className="text-muted-foreground text-sm">
                Drop an image here or browse for one.
              </span>
            </span>
          </button>
        )}
      </div>

      {errors.length > 0 ? (
        <Alert variant="destructive" className="m-0">
          <AlertCircleIcon aria-hidden="true" />
          <AlertTitle>Cover upload issue</AlertTitle>
          <AlertDescription>
            {errors.map((error) => (
              <p key={error}>{error}</p>
            ))}
          </AlertDescription>
        </Alert>
      ) : null}
    </div>
  )
}

export function AddProjectDialog() {
  const [open, setOpen] = useState(true)
  const [projectName, setProjectName] = useState<string>("Atlas Launch System")
  const [projectKey, setProjectKey] = useState<string>("ALS")
  const [projectSummary, setProjectSummary] = useState<string>(
    "Coordinate launch tasks, owner reviews, and delivery checkpoints for the next workspace release."
  )
  const [projectStatus, setProjectStatus] = useState<ProjectStatus>("planned")
  const [priority, setPriority] = useState<ProjectPriority>("medium")
  const [selectedAssignees, setSelectedAssignees] = useState<ProjectAssignee[]>(
    PROJECT_ASSIGNEES.filter((assignee) => assignee.defaultSelected)
  )
  const [selectedLabels, setSelectedLabels] = useState<ProjectLabelOption[]>(
    PROJECT_LABEL_OPTIONS.filter((label) => label.defaultSelected)
  )

  const canCreateProject =
    projectName.trim().length > 0 && selectedAssignees.length > 0

  return (
    <TooltipProvider delay={150}>
      <Dialog open={open} onOpenChange={setOpen}>
        <div className="flex min-h-[360px] items-center justify-center">
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => setOpen(true)}
          >
            <FolderIcon data-icon="inline-start" aria-hidden="true" />
            Open project dialog
          </Button>
        </div>

        <DialogContent
          className="flex max-h-[min(96svh,48rem)] max-w-[calc(100vw-1.5rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-xl"
          initialFocus={false}
          showCloseButton={false}
        >
          <DialogClose
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="absolute end-8 top-8 size-7 rounded-full bg-black/45 text-white shadow-md backdrop-blur-sm hover:bg-black/60 hover:text-white"
              />
            }
          >
            <XIcon aria-hidden="true" />
            <span className="sr-only">Close</span>
          </DialogClose>
          <DialogTitle className="sr-only">Create Project</DialogTitle>
          <DialogDescription className="sr-only">
            Add a focused project space with a cover, brief, priority, labels,
            and owners.
          </DialogDescription>

          <div className="grid min-h-0 flex-col">
            <ScrollArea className="max-h-[calc(96svh-5rem)] min-h-0">
              <div className="p-5 pb-0">
                <ProjectCoverUpload className="shrink-0" />
              </div>

              <form
                id="dialog-9-project-form"
                className="p-5 pt-4"
                onSubmit={(event) => {
                  event.preventDefault()

                  if (canCreateProject) {
                    setOpen(false)
                  }
                }}
              >
                <div>
                  <FieldGroup className="gap-4">
                    <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_9rem]">
                      <Field className="gap-2">
                        <FieldLabel htmlFor="project-name">
                          Project name
                        </FieldLabel>
                        <Input
                          id="project-name"
                          value={projectName}
                          onChange={(event) =>
                            setProjectName(event.target.value)
                          }
                        />
                      </Field>

                      <Field className="gap-2">
                        <FieldLabel htmlFor="project-key">Key</FieldLabel>
                        <Input
                          id="project-key"
                          value={projectKey}
                          onChange={(event) =>
                            setProjectKey(event.target.value)
                          }
                        />
                      </Field>
                    </div>

                    <Field className="gap-2">
                      <FieldLabelHint
                        htmlFor="project-summary"
                        label="Project brief"
                        hint="Keep the brief concise so teammates understand the first outcome quickly."
                      />
                      <Textarea
                        id="project-summary"
                        value={projectSummary}
                        onChange={(event) =>
                          setProjectSummary(event.target.value)
                        }
                        className="min-h-20 resize-none"
                      />
                    </Field>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <ProjectStatusField
                        value={projectStatus}
                        onValueChange={setProjectStatus}
                      />

                      <ProjectPriorityField
                        value={priority}
                        onValueChange={setPriority}
                      />

                      <Field className="gap-2">
                        <FieldLabelHint
                          label="Assigned"
                          hint="Choose teammates who will own the first sprint."
                        />
                        <ProjectAssigneeCombobox
                          value={selectedAssignees}
                          onValueChange={setSelectedAssignees}
                        />
                      </Field>

                      <Field className="gap-2">
                        <FieldLabelHint
                          label="Labels"
                          hint="Tag the work for planning and reporting."
                        />
                        <ProjectLabelCombobox
                          value={selectedLabels}
                          onValueChange={setSelectedLabels}
                        />
                      </Field>
                    </div>
                  </FieldGroup>
                </div>
              </form>
            </ScrollArea>
          </div>

          <DialogFooter className="m-0 flex flex-row items-center justify-end gap-2 p-5 pt-4">
            <DialogClose render={<Button type="button" variant="outline" />}>
              Cancel
            </DialogClose>
            <Button
              type="submit"
              form="dialog-9-project-form"
              disabled={!canCreateProject}
            >
              <PlusIcon data-icon="inline-start" aria-hidden="true" />
              Create project
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </TooltipProvider>
  )
}