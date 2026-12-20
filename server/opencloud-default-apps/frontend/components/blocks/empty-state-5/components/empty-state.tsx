import { Frame, FramePanel } from "@/components/reui/frame"

import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { LayersIcon, SparklesIcon, SearchIcon } from "lucide-react"

export function EmptyState() {
  return (
    <Frame className="relative mx-auto w-full max-w-4xl">
      {/* Content */}
      <FramePanel className="overflow-hidden p-0! shadow-none!">
        <div className="grid min-h-[440px] grid-cols-1 items-center lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="flex min-w-0 items-center px-7 py-8 sm:px-9 sm:py-10 lg:pr-5">
            <Empty className="items-start justify-center gap-6 text-left">
              <EmptyHeader className="max-w-md items-start gap-4 text-left">
                <EmptyMedia
                  variant="icon"
                  className="mb-0 items-center justify-center self-start"
                >
                  <LayersIcon aria-hidden="true" />
                </EmptyMedia>

                <div className="flex flex-col gap-2">
                  <EmptyTitle className="text-xl font-semibold tracking-tight sm:text-2xl">
                    No Brief Is Ready Yet
                  </EmptyTitle>
                  <EmptyDescription className="text-sm/relaxed">
                    <span className="block">
                      Pull open signals, notes, and decisions into one
                    </span>
                    <span className="block">
                      clear brief before the review starts.
                    </span>
                  </EmptyDescription>
                </div>
              </EmptyHeader>

              <EmptyContent className="max-w-none items-start gap-0 text-left">
                <div className="flex w-full items-center gap-2 max-[420px]:flex-wrap">
                  <Button type="button" className="shrink-0 whitespace-nowrap">
                    <SparklesIcon data-icon="inline-start" aria-hidden="true" />
                    Draft Brief
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    className="shrink-0 whitespace-nowrap"
                  >
                    <SearchIcon data-icon="inline-start" aria-hidden="true" />
                    Browse Signals
                  </Button>
                </div>
              </EmptyContent>
            </Empty>
          </div>

          <div className="bg-muted/10 -mr-10 -mb-30 flex min-w-0 items-end px-6 pt-2 pb-0 sm:px-7 lg:pl-0">
            <div className="bg-background border-border/60 flex min-h-[350px] min-w-[450px] overflow-hidden rounded-xl border shadow-lg shadow-black/5 sm:min-h-[360px] lg:min-h-[420px]" />
          </div>
        </div>
      </FramePanel>
    </Frame>
  )
}