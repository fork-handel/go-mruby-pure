import { router } from "@inertiajs/react"
import { useMemo, useState, type ReactNode } from "react"

import {
  DataGrid,
  DataGridContainer,
  dataGridFeatures,
  type DataGridFeatures,
} from "@/components/reui/data-grid/data-grid"
import { DataGridColumnHeader } from "@/components/reui/data-grid/data-grid-column-header"
import { DataGridScrollArea } from "@/components/reui/data-grid/data-grid-scroll-area"
import { DataGridTable } from "@/components/reui/data-grid/data-grid-table"
import { Input } from "@/components/ui/input"
import { useTable, type ColumnDef, type RowData, type SortingState } from "@tanstack/react-table"

export type IndexColumn<Row extends RowData> = ColumnDef<DataGridFeatures, Row>

export default function IndexTable<Row extends RowData>({
  columns,
  data,
  getRowId,
  href,
  search,
  placeholder = "Search",
  empty,
  toolbar,
  fill,
  flush,
  maxHeight,
  query: queryProp,
  onQueryChange,
  sort,
  onSortChange,
}: {
  columns: IndexColumn<Row>[]
  data: Row[]
  getRowId: (row: Row) => string
  href?: (row: Row) => string
  search?: (row: Row) => (string | null | undefined)[]
  placeholder?: string
  empty: ReactNode
  toolbar?: ReactNode
  fill?: boolean
  flush?: boolean
  maxHeight?: string
  query?: string
  onQueryChange?: (query: string) => void
  sort?: string
  onSortChange?: (sort: string) => void
}) {
  const [localSorting, setLocalSorting] = useState<SortingState>([])
  const [localQuery, setLocalQuery] = useState("")

  const controlled = queryProp !== undefined && onQueryChange !== undefined
  const query = controlled ? queryProp : localQuery
  const setQuery = controlled ? onQueryChange : setLocalQuery

  const sortControlled = sort !== undefined && onSortChange !== undefined
  const sorting: SortingState = sortControlled
    ? sort
      ? [{ id: sort.replace(/^-/, ""), desc: sort.startsWith("-") }]
      : []
    : localSorting
  const setSorting = (next: SortingState | ((old: SortingState) => SortingState)) => {
    const value = typeof next === "function" ? next(sorting) : next
    if (!sortControlled) return setLocalSorting(value)

    const first = value[0]
    onSortChange(first ? `${first.desc ? "-" : ""}${first.id}` : "")
  }

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle || !search) return data

    return data.filter((row) =>
      search(row).some((field) => (field ?? "").toLowerCase().includes(needle)),
    )
  }, [data, query, search])

  const table = useTable({
    features: dataGridFeatures,
    columns,
    data: rows,
    getRowId,
    state: { sorting },
    onSortingChange: setSorting,
    manualPagination: true,
  })

  if (data.length === 0) return <>{empty}</>

  return (
    <div
      className={
        fill ? "flex min-h-0 flex-1 flex-col" : "flex min-h-0 flex-col gap-4"
      }
    >
      {(search || toolbar) && (
        <div
          className={`flex flex-wrap items-center gap-2 ${
            fill ? "shrink-0 border-b px-4 py-3" : flush ? "px-4 pt-4" : ""
          }`}
        >
          {search && (
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={placeholder}
              className="max-w-xs"
            />
          )}
          <span className="text-muted-foreground text-sm tabular-nums">
            {rows.length === data.length
              ? `${data.length} ${data.length === 1 ? "row" : "rows"}`
              : `${rows.length} of ${data.length}`}
          </span>
          {toolbar && <div className="ms-auto flex items-center gap-2">{toolbar}</div>}
        </div>
      )}

      <DataGrid
        table={table}
        recordCount={rows.length}
        {...(fill ? { className: "flex min-h-0 flex-1 flex-col" } : {})}
        onRowClick={href ? (row: Row) => router.visit(href(row)) : undefined}
        tableLayout={{
          dense: true,
          headerSticky: true,
          rowRounded: false,
          columnsResizable: true,
          width: "auto",
        }}
        tableClassNames={{ headerSticky: "sticky top-0 z-40 bg-background" }}
      >
        {/* The scroll area wraps itself in a bare `relative` div, so its own
            h-full would resolve against an auto height. Stretching that
            wrapper is what gives the viewport inside it something to scroll
            within — the same reason app/admin/table.rb does it. */}
        <DataGridContainer
          className={
            fill
              ? "min-h-0 flex-1 rounded-none border-0 [&>div:first-child]:h-full"
              : flush
                ? "rounded-none border-0"
                : undefined
          }
        >
          {/* The cap has to reach the viewport as well: it is h-full against
              an auto-height root, so capping the root alone just lets the
              viewport overflow it instead of scrolling inside it. */}
          <DataGridScrollArea
            className={
              fill
                ? "h-full"
                : maxHeight
                  ? "[&_[data-slot=scroll-area-viewport]]:max-h-[inherit]"
                  : undefined
            }
            style={!fill && maxHeight ? { maxHeight } : undefined}
          >
            <DataGridTable />
          </DataGridScrollArea>
        </DataGridContainer>
      </DataGrid>

      {rows.length === 0 && (
        <p className="text-muted-foreground py-8 text-center text-sm">
          Nothing matches “{query}”.
        </p>
      )}
    </div>
  )
}

export const indexColumn = <Row extends RowData,>(
  id: string,
  title: string,
  cell: (row: Row) => ReactNode,
  options: Partial<IndexColumn<Row>> & { value?: (row: Row) => unknown } = {},
): IndexColumn<Row> => {
  const { value, ...rest } = options

  return {
    id,
    accessorFn: (row: Row) => (value ? value(row) : (row as Record<string, unknown>)[id]),
    header: ({ column }) => <DataGridColumnHeader title={title} column={column} />,
    cell: ({ row }) => cell(row.original),
    size: 180,
    ...rest,
  }
}
