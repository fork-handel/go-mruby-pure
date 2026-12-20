import { EmptyState } from "./components/empty-state"

export function Page() {
  return (
    <div className="flex min-h-svh w-full items-center justify-center p-4 sm:p-8 md:p-12">
      <EmptyState />
    </div>
  )
}