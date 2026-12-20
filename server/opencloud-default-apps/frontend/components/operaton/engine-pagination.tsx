import { router } from "@inertiajs/react"

import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"

export default function EnginePagination({
  page,
  perPage,
  total,
  path,
  params = {},
}: {
  page: number
  perPage: number
  total: number
  path: string
  params?: Record<string, string>
}) {
  const pages = Math.max(1, Math.ceil(total / perPage))
  if (pages <= 1) return null

  const go = (next: number) =>
    router.get(path, { ...params, page: String(next) }, { preserveState: false })

  const start = Math.max(1, Math.min(page - 2, pages - 4))
  const window = Array.from({ length: Math.min(5, pages) }, (_, index) => start + index)

  return (
    <div className="flex items-center justify-between border-t px-4 py-2">
      <span className="text-muted-foreground text-xs tabular-nums">
        {(page - 1) * perPage + 1}–{Math.min(page * perPage, total)} of {total}
      </span>

      <Pagination className="mx-0 w-auto">
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious
              href="#"
              aria-disabled={page === 1}
              className={page === 1 ? "pointer-events-none opacity-50" : undefined}
              onClick={(event) => {
                event.preventDefault()
                if (page > 1) go(page - 1)
              }}
            />
          </PaginationItem>

          {window.map((candidate) => (
            <PaginationItem key={candidate}>
              <PaginationLink
                href="#"
                isActive={candidate === page}
                onClick={(event) => {
                  event.preventDefault()
                  go(candidate)
                }}
              >
                {candidate}
              </PaginationLink>
            </PaginationItem>
          ))}

          <PaginationItem>
            <PaginationNext
              href="#"
              aria-disabled={page === pages}
              className={page === pages ? "pointer-events-none opacity-50" : undefined}
              onClick={(event) => {
                event.preventDefault()
                if (page < pages) go(page + 1)
              }}
            />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    </div>
  )
}
