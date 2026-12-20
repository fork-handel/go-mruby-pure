import { TicketDetailsSheet } from "./components/ticket-details-sheet"

export function Page() {
  return (
    <main
      className="flex min-h-svh w-full items-center justify-center p-6 sm:p-10 md:p-12"
      aria-labelledby="page-heading"
    >
      <h1 id="page-heading" className="sr-only">
        Editable ticket details sheet
      </h1>
      <TicketDetailsSheet />
    </main>
  )
}