import { IconStack } from "@/components/reui/icon-stack"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { RouteIcon } from "lucide-react"

export function EmptyState() {
  return (
    <div className="flex w-full max-w-4xl flex-col gap-4">
      {/* Heading */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1">
          <h2 className="text-xl font-semibold tracking-tight">
            Routing Signals
          </h2>
          <p className="text-muted-foreground text-sm">
            Shape incoming work before it reaches the roadmap.
          </p>
        </div>

        <Button type="button" size="sm" className="w-full sm:w-auto">
          Add signal
        </Button>
      </div>

      {/* Card */}
      <Card className="bg-muted min-h-[330px] p-0 shadow-none">
        <CardContent className="flex min-h-[330px] items-center justify-center p-6 sm:p-10">
          <Empty className="max-w-md gap-5 bg-transparent p-0">
            <EmptyHeader className="items-center gap-5 text-center">
              <EmptyMedia className="mb-0">
                <IconStack aria-hidden="true">
                  <RouteIcon strokeWidth="1.9" aria-hidden="true" />
                </IconStack>
              </EmptyMedia>

              <div className="flex flex-col items-center gap-2">
                <EmptyTitle className="text-base font-semibold tracking-tight">
                  Create signals to route new work
                </EmptyTitle>
                <EmptyDescription className="max-w-sm text-sm/relaxed">
                  Define signals so every intake item starts with context.
                </EmptyDescription>
              </div>
            </EmptyHeader>
          </Empty>
        </CardContent>
      </Card>
    </div>
  )
}