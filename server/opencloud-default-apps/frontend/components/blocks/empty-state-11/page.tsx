import { EmptyState } from "./components/empty-state"

export function Page() {
  return (
    <main
      className="flex min-h-svh w-full items-center justify-center p-4 sm:p-8 md:p-12"
      aria-labelledby="page-heading"
    >
      <h1 id="page-heading" className="sr-only">
        Signal routing empty state
      </h1>
      <EmptyState />
    </main>
  )
}