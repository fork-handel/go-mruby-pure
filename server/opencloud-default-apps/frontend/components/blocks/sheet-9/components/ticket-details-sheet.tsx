import {
  Fragment,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react"
import {
  Badge,
  badgeVariants,
  type BadgeProps,
} from "@/components/reui/badge"
import { cn } from "cn"
import { toast } from "sonner"

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxValue,
  useComboboxAnchor,
} from "@/components/ui/combobox"
import { FieldLabel } from "@/components/ui/field"
import {
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group"
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@/components/ui/item"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { TooltipProvider } from "@/components/ui/tooltip"
import {
  CATEGORY_OPTIONS,
  COLLABORATORS,
  DEFAULT_TICKET_DETAILS,
  PRIORITY_OPTIONS,
  REQUEST_FORM_OPTIONS,
  SOURCE_OPTIONS,
  STATUS_OPTIONS,
  TAG_OPTIONS,
  TICKET_DETAIL_TIPS,
  TICKET_TIMESTAMPS,
  type SupportMember,
  type TicketDetailsValue,
  type TicketSelectOption,
} from "./data"
import { EditableDetailRow } from "./editable-detail-row"
import { CircleCheckIcon, ZapIcon, InboxIcon, CalendarIcon, ShieldCheckIcon, AlertTriangleIcon, ClockIcon, CircleDotIcon, BellIcon, XIcon, FileTextIcon, HashIcon, ChevronRightIcon, FlagIcon, ExternalLinkIcon } from "lucide-react"

const FORM_ID = "sheet-9-ticket-details"
const SAVE_DELAY_MS = 1800
const mutedIconButtonClassName = "text-muted-foreground hover:text-foreground"

type EditableRowId = keyof TicketDetailsValue

const ADVANCED_ROW_IDS: EditableRowId[] = [
  "category",
  "collaboratorIds",
  "notifyRequester",
]

const ADVANCED_ROW_ID_SET = new Set<EditableRowId>(ADVANCED_ROW_IDS)

function cloneTicketDetailField<TKey extends keyof TicketDetailsValue>(
  value: TicketDetailsValue[TKey]
): TicketDetailsValue[TKey] {
  if (Array.isArray(value)) {
    return [...value] as TicketDetailsValue[TKey]
  }

  return value
}

function cloneTicketDetails(value: TicketDetailsValue): TicketDetailsValue {
  return {
    ...value,
    tags: [...value.tags],
    collaboratorIds: [...value.collaboratorIds],
  }
}

function getOptionLabel<TValue extends string>(
  options: TicketSelectOption<TValue>[],
  value: TValue
) {
  return options.find((option) => option.value === value)?.label ?? value
}

function getRequestFormLabel(value: string) {
  return getOptionLabel(REQUEST_FORM_OPTIONS, value)
}

function formatDueDate(value: string) {
  const date = new Date(`${value}T12:00:00`)

  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date)
}

function parseDateValue(value: string) {
  return value ? new Date(`${value}T12:00:00`) : undefined
}

function formatDateValue(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")

  return `${year}-${month}-${day}`
}

function getCollaborators(ids: string[]) {
  const selectedIds = new Set(ids)

  return COLLABORATORS.filter((member) => selectedIds.has(member.id))
}

function getTagVariant(tag: string): BadgeProps["variant"] {
  if (tag === "Security") {
    return "success-light"
  }

  if (tag === "VIP" || tag === "Finance") {
    return "warning-light"
  }

  if (tag === "Automation") {
    return "info-light"
  }

  return "primary-light"
}

function getToastIcon() {
  return (
    <CircleCheckIcon className="text-success size-4 shrink-0" aria-hidden="true" />
  )
}

function ToastTitle({ icon, children }: { icon: ReactNode; children: string }) {
  return (
    <span className="flex items-center gap-2">
      {icon}
      <span className="min-w-0">{children}</span>
    </span>
  )
}

function ToastDescription({ children }: { children: string }) {
  return (
    <span className="grid grid-cols-[1rem_1fr] gap-2">
      <span aria-hidden="true" />
      <span>{children}</span>
    </span>
  )
}

function showTicketToast(title: string, description: string) {
  const toastTitle = <ToastTitle icon={getToastIcon()}>{title}</ToastTitle>
  const options = {
    description: <ToastDescription>{description}</ToastDescription>,
    icon: null,
  }

  toast.success(toastTitle, options)
}

function DetailValue({
  icon,
  children,
  className,
}: {
  icon?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <span
      className={cn(
        "text-foreground flex min-h-8 min-w-0 items-center gap-2 text-sm font-medium",
        className
      )}
    >
      {icon ? (
        <span className="text-muted-foreground flex shrink-0 items-center">
          {icon}
        </span>
      ) : null}
      <span className="min-w-0 truncate">{children}</span>
    </span>
  )
}

function PriorityValue({
  priority,
}: {
  priority: TicketDetailsValue["priority"]
}) {
  return (
    <DetailValue
      icon={
        <ZapIcon className="size-4" aria-hidden="true" />
      }
    >
      {getOptionLabel(PRIORITY_OPTIONS, priority)}
    </DetailValue>
  )
}

function SourceValue({ source }: { source: TicketDetailsValue["source"] }) {
  return (
    <DetailValue
      icon={
        <InboxIcon className="size-4" aria-hidden="true" />
      }
    >
      {getOptionLabel(SOURCE_OPTIONS, source)}
    </DetailValue>
  )
}

function CategoryValue({
  category,
}: {
  category: TicketDetailsValue["category"]
}) {
  return <DetailValue>{getOptionLabel(CATEGORY_OPTIONS, category)}</DetailValue>
}

function SelectEditor<TValue extends string>({
  id,
  value,
  options,
  disabled,
  renderValue,
  renderOption,
  onValueChange,
}: {
  id: string
  value: TValue
  options: TicketSelectOption<TValue>[]
  disabled: boolean
  renderValue?: (value: TValue) => ReactNode
  renderOption?: (option: TicketSelectOption<TValue>) => ReactNode
  onValueChange: (value: TValue) => void
}) {
  return (
    <Select
      value={value}
      disabled={disabled}
      onValueChange={(nextValue) => nextValue && onValueChange(nextValue)}
    >
      <SelectTrigger
        id={id}
        size="sm"
        disabled={disabled}
        className="h-8 min-w-0 flex-1 border-0 px-2.5 shadow-none focus:ring-0 focus-visible:ring-0"
      >
        <SelectValue>
          {renderValue ? renderValue(value) : getOptionLabel(options, value)}
        </SelectValue>
      </SelectTrigger>
      <SelectContent className="w-(--anchor-width)">
        <SelectGroup>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {renderOption ? renderOption(option) : option.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}

function DatePickerEditor({
  id,
  value,
  disabled,
  onValueChange,
}: {
  id: string
  value: string
  disabled: boolean
  onValueChange: (value: string) => void
}) {
  const selectedDate = parseDateValue(value)
  const [open, setOpen] = useState(false)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            type="button"
            id={id}
            variant="ghost"
            disabled={disabled}
            className="h-8 min-w-0 flex-1 justify-between px-2.5 text-sm font-medium hover:bg-transparent focus-visible:ring-0"
          >
            <span className="flex min-w-0 items-center gap-2">
              <CalendarIcon aria-hidden="true" className="text-muted-foreground size-4 shrink-0" />
              <span
                className={cn(
                  "truncate",
                  !selectedDate && "text-muted-foreground"
                )}
              >
                {selectedDate ? formatDueDate(value) : "Select due date"}
              </span>
            </span>
          </Button>
        }
      />
      <PopoverContent
        align="start"
        sideOffset={6}
        className="bg-popover text-popover-foreground w-auto rounded-md border p-0 shadow-md"
      >
        <Calendar
          mode="single"
          selected={selectedDate}
          defaultMonth={selectedDate}
          onSelect={(date) => {
            if (date) {
              onValueChange(formatDateValue(date))
              setOpen(false)
            }
          }}
        />
      </PopoverContent>
    </Popover>
  )
}

function RequestFormCombobox({
  id,
  value,
  disabled,
  onValueChange,
}: {
  id: string
  value: string
  disabled: boolean
  onValueChange: (value: string) => void
}) {
  const selectedForm =
    REQUEST_FORM_OPTIONS.find((option) => option.value === value) ??
    REQUEST_FORM_OPTIONS[0]

  return (
    <Combobox
      items={REQUEST_FORM_OPTIONS}
      value={selectedForm}
      disabled={disabled}
      itemToStringLabel={(option) => option.label}
      itemToStringValue={(option) => option.value}
      isItemEqualToValue={(item, currentValue) =>
        item.value === currentValue.value
      }
      onValueChange={(option) => {
        if (option) {
          onValueChange(option.value)
        }
      }}
    >
      <ComboboxInput
        id={id}
        disabled={disabled}
        placeholder="Select request form"
        className="has-[[data-slot=input-group-control]:focus-visible]:border-input! h-8 min-w-0 flex-1 border-0 bg-transparent shadow-none focus-visible:ring-0 has-[[data-slot=input-group-control]:focus-visible]:shadow-none! has-[[data-slot=input-group-control]:focus-visible]:ring-0!"
      />
      <ComboboxContent className="w-(--anchor-width) min-w-(--anchor-width)">
        <ComboboxEmpty>No forms found.</ComboboxEmpty>
        <ComboboxList>
          {(option) => (
            <ComboboxItem key={option.value} value={option}>
              <span className="flex min-w-0 flex-col">
                <span className="truncate">{option.label}</span>
                <span className="text-muted-foreground truncate text-sm">
                  {option.description}
                </span>
              </span>
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}

function TagsCombobox({
  selectedTags,
  disabled,
  onValueChange,
}: {
  selectedTags: string[]
  disabled: boolean
  onValueChange: (tags: string[]) => void
}) {
  const anchor = useComboboxAnchor()

  return (
    <Combobox
      multiple
      items={TAG_OPTIONS}
      value={selectedTags}
      disabled={disabled}
      onValueChange={onValueChange}
    >
      <ComboboxChips
        ref={anchor}
        className="h-auto! min-h-8! flex-1 flex-wrap! items-center gap-1.5 overflow-visible border-0 bg-transparent px-2 py-1! shadow-none ring-0 focus-within:ring-0 has-data-[slot=combobox-chip]:pl-1"
      >
        <ComboboxValue>
          {(tags: string[]) => (
            <Fragment>
              {tags.map((tag) => (
                <ComboboxChip
                  key={tag}
                  showRemove={true}
                  className={cn(
                    badgeVariants({
                      variant: getTagVariant(tag),
                      radius: "default",
                    }),
                    "rounded-full"
                  )}
                >
                  {tag}
                </ComboboxChip>
              ))}
              <ComboboxChipsInput
                disabled={disabled}
                placeholder=""
                className="min-w-20 flex-1 bg-transparent"
              />
            </Fragment>
          )}
        </ComboboxValue>
      </ComboboxChips>
      <ComboboxContent
        anchor={anchor}
        className="max-w-(--anchor-width) min-w-(--anchor-width)"
      >
        <ComboboxEmpty>No tags found.</ComboboxEmpty>
        <ComboboxList>
          {(tag) => (
            <ComboboxItem key={tag} value={tag}>
              {tag}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}

function CollaboratorsCombobox({
  selectedMemberIds,
  disabled,
  onValueChange,
}: {
  selectedMemberIds: string[]
  disabled: boolean
  onValueChange: (memberIds: string[]) => void
}) {
  const anchor = useComboboxAnchor()
  const selectedMembers = getCollaborators(selectedMemberIds)

  return (
    <Combobox
      multiple
      items={COLLABORATORS}
      value={selectedMembers}
      disabled={disabled}
      itemToStringValue={(member: SupportMember) => member.name}
      isItemEqualToValue={(item, value) => item.id === value.id}
      onValueChange={(members) =>
        onValueChange(members.map((member) => member.id))
      }
    >
      <ComboboxChips
        ref={anchor}
        className="h-auto! min-h-8! flex-1 flex-wrap! items-center gap-1.5 overflow-visible border-0 bg-transparent px-2 py-1! shadow-none ring-0 focus-within:ring-0 has-data-[slot=combobox-chip]:pl-1"
      >
        <ComboboxValue>
          {(members: SupportMember[]) => (
            <Fragment>
              {members.map((member) => (
                <ComboboxChip
                  key={member.id}
                  showRemove={true}
                  className={cn(
                    badgeVariants({ variant: "outline" }),
                    "min-w-0 gap-1.5"
                  )}
                >
                  <Avatar className="size-4">
                    <AvatarImage src={member.src} alt={member.name} />
                    <AvatarFallback className="text-[8px]">
                      {member.initials}
                    </AvatarFallback>
                  </Avatar>
                  {member.name}
                </ComboboxChip>
              ))}
              <ComboboxChipsInput
                disabled={disabled}
                placeholder=""
                className="min-w-20 flex-1 bg-transparent"
              />
            </Fragment>
          )}
        </ComboboxValue>
      </ComboboxChips>
      <ComboboxContent
        anchor={anchor}
        className="max-w-(--anchor-width) min-w-(--anchor-width)"
      >
        <ComboboxEmpty>No members found.</ComboboxEmpty>
        <ComboboxList>
          {(member) => (
            <ComboboxItem key={member.id} value={member}>
              <Item size="xs" className="p-0">
                <Avatar className="size-6">
                  <AvatarImage src={member.src} alt={member.name} />
                  <AvatarFallback>{member.initials}</AvatarFallback>
                </Avatar>
                <ItemContent>
                  <ItemTitle className="whitespace-nowrap">
                    {member.name}
                  </ItemTitle>
                  <ItemDescription>{member.role}</ItemDescription>
                </ItemContent>
              </Item>
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}

function TagList({ tags }: { tags: string[] }) {
  return (
    <span className="flex min-h-6 min-w-0 flex-wrap items-center gap-1.5 overflow-visible">
      {tags.map((tag) => (
        <Badge key={tag} variant={getTagVariant(tag)} className="shrink-0">
          {tag}
        </Badge>
      ))}
    </span>
  )
}

function CollaboratorList({ members }: { members: SupportMember[] }) {
  return (
    <span className="flex min-h-6 min-w-0 flex-wrap items-center gap-1.5 overflow-visible">
      {members.map((member) => (
        <Badge key={member.id} variant="outline" className="min-w-0 gap-1.5">
          <Avatar className="size-3.5">
            <AvatarImage src={member.src} alt={member.name} />
            <AvatarFallback className="text-[8px]">
              {member.initials}
            </AvatarFallback>
          </Avatar>
          <span className="max-w-32 truncate">{member.name}</span>
        </Badge>
      ))}
    </span>
  )
}

function SlaBadge({ met }: { met: boolean }) {
  return (
    <Badge variant={met ? "success-light" : "warning-light"}>
      {met ? (
        <ShieldCheckIcon aria-hidden="true" />
      ) : (
        <AlertTriangleIcon aria-hidden="true" />
      )}
      {met ? "SLA Met" : "At Risk"}
    </Badge>
  )
}

function StatusBadge({ status }: { status: TicketDetailsValue["status"] }) {
  if (status === "resolved") {
    return (
      <Badge variant="success-light">
        <CircleCheckIcon aria-hidden="true" />
        Resolved
      </Badge>
    )
  }

  if (status === "waiting") {
    return (
      <Badge variant="warning-light">
        <ClockIcon aria-hidden="true" />
        Waiting
      </Badge>
    )
  }

  return (
    <Badge variant="info-light">
      <CircleDotIcon aria-hidden="true" />
      Open
    </Badge>
  )
}

function UpdatesValue({
  notifyRequester,
}: {
  notifyRequester: TicketDetailsValue["notifyRequester"]
}) {
  return (
    <DetailValue
      icon={
        <BellIcon className="size-4" aria-hidden="true" />
      }
    >
      {notifyRequester ? "Requester notified" : "Internal only"}
    </DetailValue>
  )
}

export function TicketDetailsSheet() {
  const [details, setDetails] = useState<TicketDetailsValue>(() =>
    cloneTicketDetails(DEFAULT_TICKET_DETAILS)
  )
  const [draft, setDraft] = useState<TicketDetailsValue>(() =>
    cloneTicketDetails(DEFAULT_TICKET_DETAILS)
  )
  const [editingRows, setEditingRows] = useState<EditableRowId[]>([])
  const [savingRows, setSavingRows] = useState<EditableRowId[]>([])
  const [showAllValues, setShowAllValues] = useState(false)
  const [sheetOpen, setSheetOpen] = useState(true)
  const saveTimersRef = useRef<number[]>([])

  const collaborators = getCollaborators(details.collaboratorIds)
  const hasEditingRows = editingRows.length > 0
  const isSaving = savingRows.length > 0
  const advancedRowsActive =
    editingRows.some((rowId) => ADVANCED_ROW_ID_SET.has(rowId)) ||
    savingRows.some((rowId) => ADVANCED_ROW_ID_SET.has(rowId))
  const showAdvancedRows = showAllValues || advancedRowsActive

  useEffect(() => {
    return () => {
      saveTimersRef.current.forEach((timer) => window.clearTimeout(timer))
    }
  }, [])

  function beginRowEditing(rowId: EditableRowId) {
    if (isSaving) {
      return
    }

    setDraft((currentDraft) => ({
      ...currentDraft,
      [rowId]: cloneTicketDetailField(details[rowId]),
    }))
    setEditingRows((currentRows) =>
      currentRows.includes(rowId) ? currentRows : [...currentRows, rowId]
    )
  }

  function cancelRowEditing(rowId: EditableRowId) {
    if (isSaving) {
      return
    }

    setDraft((currentDraft) => ({
      ...currentDraft,
      [rowId]: cloneTicketDetailField(details[rowId]),
    }))
    setEditingRows((currentRows) =>
      currentRows.filter((currentRow) => currentRow !== rowId)
    )
  }

  function updateDraft<TKey extends keyof TicketDetailsValue>(
    key: TKey,
    value: TicketDetailsValue[TKey]
  ) {
    setDraft((currentDraft) => ({
      ...currentDraft,
      [key]: value,
    }))
  }

  function saveRowEditing(rowId: EditableRowId) {
    if (isSaving) {
      return
    }

    const nextValue = cloneTicketDetailField(draft[rowId])

    setSavingRows([rowId])

    const timer = window.setTimeout(() => {
      setDetails((currentDetails) => ({
        ...currentDetails,
        [rowId]: nextValue,
      }))
      setEditingRows((currentRows) =>
        currentRows.filter((currentRow) => currentRow !== rowId)
      )
      setSavingRows([])
      saveTimersRef.current = saveTimersRef.current.filter(
        (currentTimer) => currentTimer !== timer
      )

      showTicketToast(
        "Ticket detail saved",
        "The requester timeline and team view were updated."
      )
    }, SAVE_DELAY_MS)

    saveTimersRef.current = [...saveTimersRef.current, timer]
  }

  function saveAllEditing() {
    if (!hasEditingRows || isSaving) {
      return
    }

    const rowIds = [...editingRows]
    const nextDetails = cloneTicketDetails(draft)

    setSavingRows(rowIds)

    const timer = window.setTimeout(() => {
      setDetails(nextDetails)
      setEditingRows([])
      setSavingRows([])
      saveTimersRef.current = saveTimersRef.current.filter(
        (currentTimer) => currentTimer !== timer
      )

      showTicketToast(
        "Ticket details saved",
        "The requester timeline and team view were updated."
      )
    }, SAVE_DELAY_MS)

    saveTimersRef.current = [...saveTimersRef.current, timer]
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    saveAllEditing()
  }

  function getEditableRowProps(rowId: EditableRowId) {
    return {
      editing: editingRows.includes(rowId),
      actionsDisabled: isSaving,
      saving: savingRows.includes(rowId),
      onEdit: () => beginRowEditing(rowId),
      onCancel: () => cancelRowEditing(rowId),
      onSave: () => saveRowEditing(rowId),
    }
  }

  return (
    <TooltipProvider delay={180}>
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetTrigger
          render={
            <Button type="button" variant="outline">
              Open details sheet
            </Button>
          }
        />
        <SheetContent
          side="right"
          showCloseButton={false}
          className="inset-y-4 right-4 left-auto h-[calc(100svh-2rem)] w-[min(32rem,calc(100vw-2rem))] max-w-none overflow-hidden rounded-xl p-0 outline-none"
        >
          {/* Header */}
          <SheetHeader className="shrink-0 p-0">
            <div className="flex min-h-12 items-center justify-between gap-2 border-b px-4">
              <SheetTitle className="min-w-0 truncate text-base font-semibold">
                Ticket details
              </SheetTitle>

              {/* Actions */}
              <div className="flex shrink-0 items-center gap-1">
                <SheetClose
                  render={
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Close sheet"
                      className={mutedIconButtonClassName}
                    >
                      <XIcon aria-hidden="true" />
                    </Button>
                  }
                />
              </div>
            </div>
            <SheetDescription className="sr-only">
              Review and edit ticket details.
            </SheetDescription>
          </SheetHeader>

          {/* Content */}
          <div className="min-h-0 flex-1">
            <ScrollArea className="h-full">
              <div className="flex min-h-full flex-col px-2 pt-2 pb-6">
                <div className="flex flex-col gap-0">
                  <EditableDetailRow
                    label="Due Date"
                    hint="Target response date used for queue priority."
                    {...getEditableRowProps("dueDate")}
                    display={
                      <DetailValue
                        icon={
                          <CalendarIcon className="size-4" aria-hidden="true" />
                        }
                      >
                        {formatDueDate(details.dueDate)}
                      </DetailValue>
                    }
                    renderEdit={(active) => (
                      <DatePickerEditor
                        id="sheet-9-due-date"
                        value={draft.dueDate}
                        disabled={!active}
                        onValueChange={(value) => updateDraft("dueDate", value)}
                      />
                    )}
                  />
                  <EditableDetailRow
                    label="Status"
                    {...getEditableRowProps("status")}
                    display={<StatusBadge status={details.status} />}
                    renderEdit={(active) => (
                      <SelectEditor
                        id="sheet-9-status"
                        value={draft.status}
                        options={STATUS_OPTIONS}
                        disabled={!active}
                        renderValue={(value) => <StatusBadge status={value} />}
                        renderOption={(option) => (
                          <StatusBadge status={option.value} />
                        )}
                        onValueChange={(value) => updateDraft("status", value)}
                      />
                    )}
                  />
                  <EditableDetailRow
                    label="Priority"
                    {...getEditableRowProps("priority")}
                    display={<PriorityValue priority={details.priority} />}
                    renderEdit={(active) => (
                      <SelectEditor
                        id="sheet-9-priority"
                        value={draft.priority}
                        options={PRIORITY_OPTIONS}
                        disabled={!active}
                        renderValue={(value) => (
                          <PriorityValue priority={value} />
                        )}
                        renderOption={(option) => (
                          <PriorityValue priority={option.value} />
                        )}
                        onValueChange={(value) =>
                          updateDraft("priority", value)
                        }
                      />
                    )}
                  />
                  <EditableDetailRow
                    label="Form"
                    {...getEditableRowProps("requestForm")}
                    display={
                      <DetailValue
                        icon={
                          <FileTextIcon className="size-4" aria-hidden="true" />
                        }
                      >
                        {getRequestFormLabel(details.requestForm)}
                      </DetailValue>
                    }
                    renderEdit={(active) => (
                      <RequestFormCombobox
                        id="sheet-9-request-form"
                        value={draft.requestForm}
                        disabled={!active}
                        onValueChange={(value) =>
                          updateDraft("requestForm", value)
                        }
                      />
                    )}
                  />
                  <EditableDetailRow
                    label="Tags"
                    align="start"
                    {...getEditableRowProps("tags")}
                    display={<TagList tags={details.tags} />}
                    renderEdit={(active) => (
                      <TagsCombobox
                        selectedTags={draft.tags}
                        disabled={!active}
                        onValueChange={(tags) => updateDraft("tags", tags)}
                      />
                    )}
                  />
                  <EditableDetailRow
                    label="SLA"
                    hint="Keeps the due-date badge and escalation checks in sync."
                    {...getEditableRowProps("slaMet")}
                    display={<SlaBadge met={details.slaMet} />}
                    renderEdit={(active) => (
                      <div className="flex h-8 min-w-0 flex-1 items-center justify-between gap-3 px-2.5">
                        <FieldLabel htmlFor="sheet-9-sla">
                          <SlaBadge met={draft.slaMet} />
                        </FieldLabel>
                        <Switch
                          id="sheet-9-sla"
                          size="sm"
                          checked={draft.slaMet}
                          disabled={!active}
                          onCheckedChange={(checked) =>
                            updateDraft("slaMet", checked)
                          }
                        />
                      </div>
                    )}
                  />
                  <EditableDetailRow
                    label="Source"
                    {...getEditableRowProps("source")}
                    display={<SourceValue source={details.source} />}
                    renderEdit={(active) => (
                      <SelectEditor
                        id="sheet-9-source"
                        value={draft.source}
                        options={SOURCE_OPTIONS}
                        disabled={!active}
                        renderValue={(value) => <SourceValue source={value} />}
                        renderOption={(option) => (
                          <SourceValue source={option.value} />
                        )}
                        onValueChange={(value) => updateDraft("source", value)}
                      />
                    )}
                  />
                  <EditableDetailRow
                    label="Channel"
                    {...getEditableRowProps("channel")}
                    display={
                      <DetailValue
                        icon={
                          <HashIcon className="size-4" aria-hidden="true" />
                        }
                      >
                        {details.channel}
                      </DetailValue>
                    }
                    renderEdit={(active) => (
                      <Fragment>
                        <InputGroupAddon>
                          <InputGroupText>
                            <HashIcon className="text-muted-foreground size-4" aria-hidden="true" />
                          </InputGroupText>
                        </InputGroupAddon>
                        <InputGroupInput
                          id="sheet-9-channel"
                          value={draft.channel}
                          disabled={!active}
                          onChange={(event) =>
                            updateDraft("channel", event.target.value)
                          }
                          onKeyDown={(event) => {
                            if (event.key === "Enter") {
                              event.preventDefault()
                              saveRowEditing("channel")
                            }

                            if (event.key === "Escape") {
                              event.preventDefault()
                              cancelRowEditing("channel")
                            }
                          }}
                          className="h-8 min-w-0 bg-transparent text-left text-sm font-medium focus-visible:ring-0!"
                        />
                      </Fragment>
                    )}
                  />

                  {showAdvancedRows ? (
                    <Fragment>
                      <EditableDetailRow
                        label="Category"
                        {...getEditableRowProps("category")}
                        display={<CategoryValue category={details.category} />}
                        renderEdit={(active) => (
                          <SelectEditor
                            id="sheet-9-category"
                            value={draft.category}
                            options={CATEGORY_OPTIONS}
                            disabled={!active}
                            renderValue={(value) => (
                              <CategoryValue category={value} />
                            )}
                            renderOption={(option) => (
                              <CategoryValue category={option.value} />
                            )}
                            onValueChange={(value) =>
                              updateDraft("category", value)
                            }
                          />
                        )}
                      />
                      <EditableDetailRow
                        label="Owners"
                        align="start"
                        {...getEditableRowProps("collaboratorIds")}
                        display={<CollaboratorList members={collaborators} />}
                        renderEdit={(active) => (
                          <CollaboratorsCombobox
                            selectedMemberIds={draft.collaboratorIds}
                            disabled={!active}
                            onValueChange={(memberIds) =>
                              updateDraft("collaboratorIds", memberIds)
                            }
                          />
                        )}
                      />
                      <EditableDetailRow
                        label="Updates"
                        {...getEditableRowProps("notifyRequester")}
                        display={
                          <UpdatesValue
                            notifyRequester={details.notifyRequester}
                          />
                        }
                        renderEdit={(active) => (
                          <div className="flex h-8 min-w-0 flex-1 items-center justify-between gap-3 px-2.5">
                            <FieldLabel htmlFor="sheet-9-updates">
                              <UpdatesValue
                                notifyRequester={draft.notifyRequester}
                              />
                            </FieldLabel>
                            <Switch
                              id="sheet-9-updates"
                              size="sm"
                              checked={draft.notifyRequester}
                              disabled={!active}
                              onCheckedChange={(checked) =>
                                updateDraft("notifyRequester", checked)
                              }
                            />
                          </div>
                        )}
                      />
                      <EditableDetailRow
                        label="Created"
                        display={
                          <DetailValue
                            icon={
                              <ClockIcon className="size-4" aria-hidden="true" />
                            }
                          >
                            {TICKET_TIMESTAMPS.createdAt}
                          </DetailValue>
                        }
                      />
                      <EditableDetailRow
                        label="Updated"
                        display={
                          <DetailValue
                            icon={
                              <CircleCheckIcon className="size-4" aria-hidden="true" />
                            }
                          >
                            {TICKET_TIMESTAMPS.updatedAt}
                          </DetailValue>
                        }
                      />
                    </Fragment>
                  ) : null}
                </div>

                <div className="mt-1 flex justify-start px-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={advancedRowsActive}
                    aria-expanded={showAdvancedRows}
                    className="text-muted-foreground h-8 gap-1.5"
                    onClick={() => setShowAllValues((visible) => !visible)}
                  >
                    {showAdvancedRows ? "Hide values" : "Show all values"}
                    <ChevronRightIcon data-icon="inline-end" className={cn(
                                                              "size-4 transition-transform",
                                                              showAdvancedRows && "rotate-90"
                                                            )} aria-hidden="true" />
                  </Button>
                </div>

                <div className="mx-4 mt-5 border-t pt-4">
                  <div className="flex min-w-0 items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2">
                      <FlagIcon className="text-muted-foreground size-4 shrink-0" aria-hidden="true" />
                      <span className="truncate text-sm font-medium">
                        Quick Tips
                      </span>
                    </div>
                    <Button
                      variant="secondary"
                      nativeButton={false}
                      className="shrink-0"
                      render={<a href="#" />}
                    >
                      View Guide
                      <ExternalLinkIcon data-icon="inline-end" aria-hidden="true" />
                    </Button>
                  </div>

                  <div className="mt-2 flex flex-col gap-1">
                    {TICKET_DETAIL_TIPS.map((tip) => (
                      <div
                        key={tip.text}
                        className="text-muted-foreground flex min-w-0 items-start gap-2 py-0.5 text-sm leading-snug"
                      >
                        <span
                          aria-hidden="true"
                          className="bg-muted-foreground/60 mt-[0.45rem] size-1.5 shrink-0 rounded-full"
                        />
                        <span>{tip.text}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </ScrollArea>
          </div>

          {/* Footer */}
          <SheetFooter className="bg-background shrink-0 border-t">
            <form id={FORM_ID} onSubmit={handleSubmit} className="w-full">
              <div className="flex gap-2">
                <Button
                  type="submit"
                  disabled={!hasEditingRows || isSaving}
                  className="min-w-0 flex-1"
                >
                  {isSaving ? <Spinner className="size-4" /> : null}
                  {isSaving ? "Saving" : "Save changes"}
                </Button>
                <SheetClose
                  render={
                    <Button
                      type="button"
                      variant="outline"
                      className="min-w-0 flex-1"
                    >
                      Close
                    </Button>
                  }
                />
              </div>
            </form>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </TooltipProvider>
  )
}