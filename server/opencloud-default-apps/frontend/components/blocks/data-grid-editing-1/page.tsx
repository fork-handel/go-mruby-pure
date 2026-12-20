import { LabelsView } from "./components/labels-view"

export function Page() {
  return (
    <main
      className="bg-background text-foreground mx-auto flex min-h-svh w-full items-start justify-center"
      aria-labelledby="page-heading"
    >
      <h1 id="page-heading" className="sr-only">
        Labels
      </h1>
      <LabelsView />
    </main>
  )
}