import { Card } from "@/components/ui/card"

export function WorkspaceContent() {
  return (
    <main className="min-h-0 flex-1 overflow-y-auto p-5" role="content">
      <div className="grid min-h-full auto-rows-min gap-4 md:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <Card
            key={index}
            className="border-border/40 bg-muted/40 aspect-video border-dashed shadow-none"
            aria-hidden="true"
          />
        ))}
        <Card
          className="border-border/40 bg-muted/40 min-h-[520px] border-dashed shadow-none md:col-span-3"
          aria-hidden="true"
        />
      </div>
    </main>
  )
}