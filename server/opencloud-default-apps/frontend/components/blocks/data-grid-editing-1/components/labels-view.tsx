import { useCallback, useMemo, useState } from "react"
import { Sortable } from "@/components/reui/sortable"

import { Button } from "@/components/ui/button"
import { LABEL_COLOR_VALUES, LABEL_RECORDS, type LabelRecord } from "./data"
import { LabelsEmptyState } from "./empty-state"
import { LabelForm, type LabelFormValues } from "./label-form"
import { LabelRow, type LabelRowAction } from "./label-row"
import { PlusIcon } from "lucide-react"

type LabelFormState =
  | {
      mode: "create"
      label: null
    }
  | {
      mode: "edit"
      label: LabelRecord
    }
  | null

const LABEL_FORM_ID = "labels-sortable-form"

const getLabelId = (label: LabelRecord) => label.id

function sortLabelsByOrder(labels: LabelRecord[]) {
  return [...labels].sort((a, b) => a.displayOrder - b.displayOrder)
}

function normalizeLabelOrder(labels: LabelRecord[]) {
  return labels.map((label, index) => ({
    ...label,
    displayOrder: index + 1,
  }))
}

function placeLabelAtOrder(labels: LabelRecord[], label: LabelRecord) {
  const orderedLabels = sortLabelsByOrder(
    labels.filter((item) => item.id !== label.id)
  )
  const insertIndex = Math.max(
    0,
    Math.min(label.displayOrder - 1, orderedLabels.length)
  )

  orderedLabels.splice(insertIndex, 0, label)

  return normalizeLabelOrder(orderedLabels)
}

function createLabelId(title: string) {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "")

  return `${slug || "label"}-${Date.now().toString(36)}`
}

function hasDuplicateTitle(
  labels: LabelRecord[],
  title: string,
  ignoreId?: string
) {
  const normalizedTitle = title.trim().toLowerCase()

  return labels.some(
    (label) =>
      label.id !== ignoreId &&
      label.title.trim().toLowerCase() === normalizedTitle
  )
}

function getFormDefaultValues(formState: LabelFormState): LabelFormValues {
  if (formState?.mode === "edit") {
    return {
      title: formState.label.title,
      color: formState.label.color,
    }
  }

  return {
    title: "",
    color: LABEL_COLOR_VALUES[0],
  }
}

export function LabelsView() {
  const [labels, setLabels] = useState<LabelRecord[]>(() =>
    normalizeLabelOrder(sortLabelsByOrder(LABEL_RECORDS))
  )
  const [formState, setFormState] = useState<LabelFormState>(null)

  const orderedLabels = useMemo(() => sortLabelsByOrder(labels), [labels])

  const formDefaultValues = useMemo(
    () => getFormDefaultValues(formState),
    [formState]
  )

  const closeForm = useCallback(() => {
    setFormState(null)
  }, [])

  const openCreateForm = useCallback(() => {
    setFormState({
      mode: "create",
      label: null,
    })
  }, [])

  const handleLabelAction = useCallback(
    (action: LabelRowAction, label: LabelRecord) => {
      if (action === "edit") {
        setFormState({
          mode: "edit",
          label,
        })
        return
      }

      setLabels((current) =>
        normalizeLabelOrder(
          sortLabelsByOrder(current).filter((item) => item.id !== label.id)
        )
      )
      setFormState((current) =>
        current?.mode === "edit" && current.label.id === label.id
          ? null
          : current
      )
    },
    []
  )

  // `Sortable` owns the splice and hands back the reordered array; the block
  // only restamps `displayOrder` so the persisted field matches the new order.
  const handleReorder = useCallback((next: LabelRecord[]) => {
    setLabels(normalizeLabelOrder(next))
  }, [])

  const handleSubmitLabel = (values: LabelFormValues) => {
    const title = values.title.trim()
    const editingLabel =
      formState?.mode === "edit" ? formState.label : undefined

    if (hasDuplicateTitle(labels, title, editingLabel?.id)) {
      return false
    }

    if (formState?.mode === "edit" && editingLabel) {
      const nextLabel: LabelRecord = {
        ...editingLabel,
        title,
        color: values.color,
      }

      setLabels((current) => placeLabelAtOrder(current, nextLabel))
      setFormState(null)
      return true
    }

    const nextLabel: LabelRecord = {
      id: createLabelId(title),
      title,
      color: values.color,
      displayOrder: 1,
    }

    setLabels((current) => placeLabelAtOrder(current, nextLabel))
    setFormState(null)
    return true
  }

  return (
    <section className="flex w-full max-w-4xl flex-col gap-3 px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className="text-xl font-semibold tracking-tight">Labels</h2>
          <p className="text-muted-foreground text-sm">
            Structure and organize project labels.
          </p>
        </div>

        <Button type="button" variant="outline" onClick={openCreateForm}>
          <PlusIcon data-icon="inline-start" aria-hidden="true" />
          Add label
        </Button>
      </div>

      <div className="flex flex-col gap-2">
        {/* Form */}
        {formState ? (
          <LabelForm
            formId={LABEL_FORM_ID}
            mode={formState.mode}
            defaultValues={formDefaultValues}
            onCancel={closeForm}
            onSubmit={handleSubmitLabel}
          />
        ) : null}

        {/* Content */}
        {orderedLabels.length > 0 ? (
          <Sortable
            value={orderedLabels}
            onValueChange={handleReorder}
            getItemValue={getLabelId}
            strategy="vertical"
            className="flex flex-col gap-2"
          >
            {orderedLabels.map((label) => (
              <LabelRow
                key={label.id}
                value={label.id}
                label={label}
                onAction={handleLabelAction}
              />
            ))}
          </Sortable>
        ) : formState ? null : (
          <LabelsEmptyState onCreate={openCreateForm} />
        )}
      </div>
    </section>
  )
}