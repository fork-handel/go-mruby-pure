# frozen_string_literal: true

# No upstream: the url named no view and no file.
get "/*" do
  status(404)
  render("+not-found")
end

__END__

import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { CalendarX } from "lucide-react"

export default function NotFound() {
  return (
    <Empty className="h-full">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <CalendarX />
        </EmptyMedia>
        <EmptyTitle>Not found</EmptyTitle>
      </EmptyHeader>
    </Empty>
  )
}
