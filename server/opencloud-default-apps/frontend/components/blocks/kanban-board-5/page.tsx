import { KanbanBoard } from "./components/kanban-board"

export function Page() {
  return (
    <main
      className="flex w-full justify-center p-6 sm:p-8"
      aria-labelledby="page-heading"
    >
      <h1 id="page-heading" className="sr-only">
        Workflow Board
      </h1>
      <KanbanBoard />
    </main>
  )
}