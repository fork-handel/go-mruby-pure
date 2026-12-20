"use client"

import { useEffect, useState } from "react"
import { Frame, FramePanel } from "@/components/reui/frame"

import { Progress } from "@/components/ui/progress"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

import {
  aiPrediction,
  progressTarget,
  rangeOptions,
  taskBuckets,
  tasksDone,
} from "./data"

export function Stats() {
  const [progress, setProgress] = useState(13)

  useEffect(() => {
    const timer = setTimeout(() => setProgress(progressTarget), 500)
    return () => clearTimeout(timer)
  }, [])

  return (
    <Frame className="w-full sm:max-w-md">
      {/* Content */}
      <FramePanel className="flex flex-col gap-5">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold">Tasks Overview</h3>
          <Select defaultValue="this-month" items={rangeOptions}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent
              align="start"
              alignItemWithTrigger={false}
              className="w-28"
            >
              {rangeOptions.map((r) => (
                <SelectItem key={r.value} value={r.value}>
                  {r.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-5">
          <div className="mb-6 grow">
            <div className="mb-1 flex items-center justify-between">
              <span className="text-muted-foreground text-sm font-medium">
                Tasks Done
              </span>
              <span className="text-muted-foreground text-sm font-semibold">
                {tasksDone}
              </span>
            </div>
            <Progress value={progress} />
          </div>

          <div className="space-y-6">
            <div className="grid grid-cols-3 gap-2.5">
              {taskBuckets.map((bucket) => (
                <div
                  key={bucket.label}
                  className="bg-muted/60 flex flex-col items-center justify-center gap-1 rounded-lg px-2 py-3.5"
                >
                  <span className={`text-lg font-bold ${bucket.color}`}>
                    {bucket.value}
                  </span>
                  <span className="text-accent-foreground text-xs">
                    {bucket.label}
                  </span>
                </div>
              ))}
            </div>

            <div className="text-muted-foreground text-center text-xs">
              AI prediction to finish all tasks:{" "}
              <span className="text-foreground font-semibold">
                {aiPrediction}
              </span>
            </div>
          </div>
        </div>
      </FramePanel>
    </Frame>
  )
}