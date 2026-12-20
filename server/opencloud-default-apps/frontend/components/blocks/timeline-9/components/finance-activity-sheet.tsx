"use client"

import { type ComponentProps, type ReactNode } from "react"
import { Badge } from "@/components/reui/badge"
import {
  Timeline,
  TimelineContent,
  TimelineDate,
  TimelineHeader,
  TimelineIndicator,
  TimelineItem,
  TimelineSeparator,
} from "@/components/reui/timeline"
import { ScrollArea as ScrollAreaPrimitive } from "@base-ui/react/scroll-area"
import { cn } from "cn"

import {
  Avatar,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
  AvatarImage,
} from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group"
import { ScrollBar } from "@/components/ui/scroll-area"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import {
  financeActivities,
  type ActivityDotBadge,
  type FinanceActivity,
} from "./data"
import { PaperclipIcon, DownloadIcon, ActivityIcon, XIcon } from "lucide-react"

const ACTIVITY_ID_PATTERN = /^(.*?)([A-Z]+-\d+)$/

function ScrollView({
  className,
  children,
  ...props
}: ComponentProps<typeof ScrollAreaPrimitive.Root> & {
  children: ReactNode
}) {
  return (
    <ScrollAreaPrimitive.Root
      data-slot="scroll-area"
      className={cn("relative", className)}
      {...props}
    >
      <ScrollAreaPrimitive.Viewport
        data-slot="scroll-area-viewport"
        className="focus-visible:ring-ring/50 size-full overflow-x-hidden overflow-y-auto rounded-lg transition-[color,box-shadow] outline-none focus-visible:ring-[3px] focus-visible:outline-1"
      >
        {children}
      </ScrollAreaPrimitive.Viewport>
      <ScrollBar />
      <ScrollAreaPrimitive.Corner />
    </ScrollAreaPrimitive.Root>
  )
}

function getInitials(name: string) {
  return name
    .split("")
    .map((part) => part[0])
    .join("")
}

function ActivityTarget({ target }: { target: string }) {
  const idMatch = target.match(ACTIVITY_ID_PATTERN)

  if (!idMatch) {
    return <span className="font-medium">{target}</span>
  }

  const [, prefix, id] = idMatch

  return (
    <>
      {prefix}
      <a
        href="#"
        className="text-foreground hover:text-primary font-medium underline underline-offset-2"
      >
        {id}
      </a>
    </>
  )
}

function ActivityAttachment({
  attachment,
}: {
  attachment: NonNullable<FinanceActivity["attachment"]>
}) {
  return (
    <ButtonGroup className="max-w-full">
      <Button
        type="button"
        variant="outline"
        size="xs"
        className="min-w-0 justify-start"
      >
        <PaperclipIcon data-icon="inline-start" aria-hidden="true" />
        <span className="min-w-0 truncate">{attachment.name}</span>
        <span className="shrink-0 opacity-60">({attachment.size})</span>
      </Button>
      <Button
        type="button"
        variant="outline"
        size="icon-xs"
        aria-label={`Download ${attachment.name}`}
      >
        <DownloadIcon aria-hidden="true" />
      </Button>
    </ButtonGroup>
  )
}

function ParticipantGroup({
  participants,
  count,
}: {
  participants: NonNullable<FinanceActivity["participants"]>
  count?: number
}) {
  return (
    <AvatarGroup className="-space-x-1">
      {participants.map((participant) => (
        <Avatar key={participant.src} className="size-5">
          <AvatarImage src={participant.src} alt={participant.fallback} />
          <AvatarFallback className="text-[9px]">
            {participant.fallback}
          </AvatarFallback>
        </Avatar>
      ))}
      {count && count > 0 ? (
        <AvatarGroupCount className="size-5 text-[9px] leading-none">
          +{count}
        </AvatarGroupCount>
      ) : null}
    </AvatarGroup>
  )
}

function DotBadge({ badge }: { badge: ActivityDotBadge }) {
  return (
    <Badge variant="outline" className="gap-1.5">
      <span
        className={cn("size-1.5 shrink-0 rounded-full", badge.dotClass)}
        aria-hidden="true"
      />
      {badge.label}
    </Badge>
  )
}

function ActivityStatusRow({ activity }: { activity: FinanceActivity }) {
  const [primaryBadge, secondaryBadge] = activity.badges

  return (
    <div className="mt-2 flex flex-wrap items-center gap-1.5">
      <TimelineDate dateTime={activity.dateTime} className="mt-0 mb-0">
        {activity.date}
      </TimelineDate>
      <DotBadge badge={primaryBadge} />
      {secondaryBadge ? (
        <Badge variant={secondaryBadge.variant}>{secondaryBadge.label}</Badge>
      ) : null}
    </div>
  )
}

function FinanceActivityTimeline() {
  return (
    <Timeline defaultValue={financeActivities.length}>
      {financeActivities.map((activity) => (
        <TimelineItem
          key={activity.id}
          step={activity.id}
          className="group-data-[orientation=vertical]/timeline:ms-10 group-data-[orientation=vertical]/timeline:not-last:pb-4"
        >
          <TimelineHeader>
            <TimelineSeparator className="bg-border! group-data-[orientation=vertical]/timeline:top-2 group-data-[orientation=vertical]/timeline:-left-8 group-data-[orientation=vertical]/timeline:h-[calc(100%-2.25rem)] group-data-[orientation=vertical]/timeline:translate-y-6" />
            <TimelineIndicator className="size-7 overflow-hidden rounded-full border-none group-data-[orientation=vertical]/timeline:-left-8">
              <Avatar className="size-7">
                <AvatarImage src={activity.avatar} alt={activity.user} />
                <AvatarFallback className="text-[10px] font-medium">
                  {getInitials(activity.user)}
                </AvatarFallback>
              </Avatar>
            </TimelineIndicator>
          </TimelineHeader>

          <TimelineContent className="min-w-0 pb-1">
            <div className="min-w-0">
              <p className="text-sm leading-5">
                <span className="text-foreground hover:text-primary font-medium">
                  {activity.user}
                </span>{" "}
                <span className="text-muted-foreground">{activity.action}</span>{" "}
                <ActivityTarget target={activity.target} />
              </p>
            </div>
            <p className="text-muted-foreground mt-1 text-xs leading-4">
              {activity.detail}
            </p>
            {(activity.attachment ||
              activity.actions?.length ||
              activity.participants?.length) && (
              <div className="mt-2 flex max-w-full flex-wrap items-center gap-1.5">
                {activity.attachment ? (
                  <ActivityAttachment attachment={activity.attachment} />
                ) : null}
                {activity.participants?.length ? (
                  <ParticipantGroup
                    participants={activity.participants}
                    count={activity.participantCount}
                  />
                ) : null}
                {activity.actions?.map((action) => (
                  <Button
                    key={action.label}
                    type="button"
                    size="xs"
                    variant={
                      action.variant === "outline" ? "outline" : "default"
                    }
                  >
                    {action.label}
                  </Button>
                ))}
              </div>
            )}
            <ActivityStatusRow activity={activity} />
          </TimelineContent>
        </TimelineItem>
      ))}
    </Timeline>
  )
}

export function FinanceActivitySheet() {
  return (
    <Sheet defaultOpen>
      <SheetTrigger
        render={
          <Button type="button" variant="outline">
            <ActivityIcon data-icon="inline-start" aria-hidden="true" />
            Open timeline
          </Button>
        }
      />
      <SheetContent
        side="right"
        showCloseButton={false}
        initialFocus={false}
        className="bg-popover flex flex-col overflow-hidden rounded-xl p-0 outline-none data-[side=right]:inset-y-4 data-[side=right]:right-4 data-[side=right]:left-auto data-[side=right]:h-[calc(100svh-2rem)] data-[side=right]:w-[min(30rem,calc(100vw-2rem))] data-[side=right]:max-w-none"
      >
        {/* Header */}
        <SheetHeader className="border-border/70 shrink-0 gap-2 border-b px-5 py-4 text-left">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex min-w-0 items-center gap-2">
                <SheetTitle className="truncate">Finance Activity</SheetTitle>
                <Badge size="xs" radius="full">
                  {financeActivities.length}
                </Badge>
              </div>
              <SheetDescription className="sr-only">
                Payouts, reviews, invoices, and ledger updates from the finance
                queue.
              </SheetDescription>
            </div>

            <SheetClose
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Dismiss finance activity timeline"
                  className="shrink-0"
                >
                  <XIcon aria-hidden="true" />
                </Button>
              }
            />
          </div>
        </SheetHeader>

        {/* Content */}
        <div className="min-h-0 flex-1">
          <ScrollView
            className="h-full min-h-0"
            aria-label="Scrollable finance activity timeline"
          >
            <div className="px-5 pt-0 pb-5">
              <FinanceActivityTimeline />
            </div>
          </ScrollView>
        </div>
      </SheetContent>
    </Sheet>
  )
}