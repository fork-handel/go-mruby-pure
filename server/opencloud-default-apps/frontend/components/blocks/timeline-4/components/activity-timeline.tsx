import { Badge } from "@/components/reui/badge"
import { Rating } from "@/components/reui/rating"
import {
  Timeline,
  TimelineContent,
  TimelineDate,
  TimelineHeader,
  TimelineIndicator,
  TimelineItem,
  TimelineSeparator,
  TimelineTitle,
} from "@/components/reui/timeline"
import { cn } from "@/lib/utils"

import {
  Avatar,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
  AvatarImage,
} from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Progress } from "@/components/ui/progress"
import {
  activityItems,
  type ActivityAttachment,
  type ActivityItem,
  type ActivityMeta,
  type ActivityParticipant,
} from "./data"
import { PaperclipIcon, DownloadIcon, CalendarIcon, EllipsisVerticalIcon, ExternalLinkIcon, LinkIcon, CalendarPlusIcon, ArchiveIcon, MessageSquareIcon } from "lucide-react"

function getInitials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
}

function AttachmentButtonGroup({
  attachment,
}: {
  attachment: ActivityAttachment
}) {
  return (
    <ButtonGroup className="max-w-full">
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="min-w-0 shrink justify-start gap-2 px-2.5"
      >
        <PaperclipIcon className="text-muted-foreground size-3.5" data-icon="inline-start" aria-hidden="true" />
        <span className="min-w-0 truncate">{attachment.name}</span>
        <span className="text-muted-foreground">({attachment.size})</span>
      </Button>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="px-2"
        aria-label={`Download ${attachment.name}`}
      >
        <DownloadIcon className="size-3.5" aria-hidden="true" />
      </Button>
    </ButtonGroup>
  )
}

function TimelineAvatarGroup({
  participants,
  extra = [],
}: {
  participants: ActivityParticipant[]
  extra?: ActivityParticipant[]
}) {
  return (
    <AvatarGroup className="-space-x-1">
      {participants.map((participant) => (
        <Avatar key={participant.name} className="size-5">
          <AvatarImage src={participant.avatar} alt={participant.name} />
          <AvatarFallback className="text-[9px]">
            {getInitials(participant.name)}
          </AvatarFallback>
        </Avatar>
      ))}
      {extra.length > 0 ? (
        <AvatarGroupCount className="size-5 text-[9px] leading-none">
          {/* A native button in both bases, so the count lists every
              participant by tap or keyboard at phone widths too. */}
          <Popover>
            <PopoverTrigger
              aria-label={`${extra.length} more: ${extra.map((person) => person.name).join(", ")}`}
              className="hover:text-foreground focus-visible:ring-ring/50 flex size-full items-center justify-center rounded-full tabular-nums outline-none focus-visible:ring-2"
            >
              +{extra.length}
            </PopoverTrigger>
            <PopoverContent align="start" className="w-auto">
              <div className="flex flex-col gap-2">
                <span className="text-muted-foreground text-xs font-medium">
                  Participants
                </span>
                <ul className="flex flex-col gap-1.5">
                  {[...participants, ...extra].map((person) => (
                    <li key={person.name} className="flex items-center gap-2">
                      <Avatar size="sm">
                        <AvatarImage src={person.avatar} alt="" />
                        <AvatarFallback>
                          {getInitials(person.name)}
                        </AvatarFallback>
                      </Avatar>
                      <span className="text-sm">{person.name}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </PopoverContent>
          </Popover>
        </AvatarGroupCount>
      ) : null}
    </AvatarGroup>
  )
}

function MetaBadge({ label, value, variant }: ActivityMeta) {
  return (
    <Badge
      variant={variant ?? "outline"}
      className="gap-1.5"
      aria-label={`${label} ${value}`}
    >
      <span className="font-normal opacity-70">{label}</span>
      <span>{value}</span>
    </Badge>
  )
}

function EventChip({
  eventDate,
  eventTime,
}: {
  eventDate?: string
  eventTime?: string
}) {
  if (!eventDate && !eventTime) {
    return null
  }

  return (
    <div className="bg-muted/50 border-border/50 text-muted-foreground inline-flex items-center gap-1.5 rounded-sm border px-2 py-1 text-[11px]">
      <CalendarIcon aria-hidden="true" className="size-3 shrink-0 opacity-60" />
      {eventDate && (
        <span className="text-foreground font-medium">{eventDate}</span>
      )}
      {eventTime && <span className="opacity-70">{eventTime}</span>}
    </div>
  )
}

function MiniProgress({
  value,
  variant = "default",
}: {
  value: number
  variant?: "default" | "success"
}) {
  const indicatorColor =
    variant === "success"
      ? "**:data-[slot=progress-indicator]:bg-success"
      : value >= 80
        ? "**:data-[slot=progress-indicator]:bg-warning"
        : "**:data-[slot=progress-indicator]:bg-primary"

  return (
    <div className="bg-muted/55 relative h-1 w-full max-w-48 overflow-hidden rounded-full">
      <div
        className="text-muted-foreground pointer-events-none absolute inset-0 opacity-20"
        aria-hidden="true"
        style={{
          backgroundImage:
            "repeating-linear-gradient(-45deg, currentColor 0, currentColor 1px, transparent 0, transparent 4px)",
        }}
      />
      <Progress
        value={value}
        aria-label="Timeline progress"
        className={cn(
          "absolute inset-0 gap-0",
          "**:data-[slot=progress-track]:h-full **:data-[slot=progress-track]:rounded-none **:data-[slot=progress-track]:bg-transparent",
          "**:data-[slot=progress-indicator]:rounded-none",
          indicatorColor
        )}
      />
    </div>
  )
}

function ActivityActionMenu({ item }: { item: ActivityItem }) {
  const primaryLabel = item.attachments
    ? "Open Shared Files"
    : item.participants
      ? "Open Meeting Notes"
      : item.badges
        ? "Open Sprint Board"
        : `Open ${item.target}`

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="text-muted-foreground -me-2 -mt-1"
            aria-label={`Open actions for ${item.target}`}
          />
        }
      >
        <EllipsisVerticalIcon className="size-4" aria-hidden="true" />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" sideOffset={6} className="w-48">
        <DropdownMenuGroup>
          <DropdownMenuItem>
            <ExternalLinkIcon aria-hidden="true" />
            {primaryLabel}
          </DropdownMenuItem>
          <DropdownMenuItem>
            <LinkIcon aria-hidden="true" />
            Copy Activity Link
          </DropdownMenuItem>
          <DropdownMenuItem>
            <CalendarPlusIcon aria-hidden="true" />
            Add Follow-Up
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem>
            <ArchiveIcon aria-hidden="true" />
            Archive Update
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function ActivityTimeline() {
  return (
    <section className="w-full max-w-lg" aria-labelledby="activity-title">
      <h1 id="activity-title" className="sr-only">
        Team Activity Timeline
      </h1>

      <Timeline defaultValue={0}>
        {activityItems.map((item) => (
          <TimelineItem
            key={item.id}
            step={item.id}
            className="group-data-[orientation=vertical]/timeline:ms-9 group-data-[orientation=vertical]/timeline:not-last:pb-6"
          >
            <TimelineHeader className="flex min-w-0 items-start justify-between gap-2.5">
              <TimelineSeparator className="bg-border group-data-[orientation=vertical]/timeline:top-1 group-data-[orientation=vertical]/timeline:-left-7 group-data-[orientation=vertical]/timeline:h-[calc(100%-2.25rem)] group-data-[orientation=vertical]/timeline:translate-y-6" />
              <TimelineIndicator
                className={cn(
                  "bg-background group-data-completed/timeline-item:border-border flex size-6 items-center justify-center rounded-full border group-data-[orientation=vertical]/timeline:-top-0.5 group-data-[orientation=vertical]/timeline:-left-7",
                  item.avatar && "overflow-hidden border-none"
                )}
              >
                {item.avatar ? (
                  <Avatar className="size-6">
                    <AvatarImage src={item.avatar} alt={item.actor} />
                    <AvatarFallback className="text-[10px] font-medium">
                      {getInitials(item.actor)}
                    </AvatarFallback>
                  </Avatar>
                ) : (
                  <span className="bg-muted size-2 rounded-full" />
                )}
              </TimelineIndicator>

              <TimelineTitle className="min-w-0 text-sm leading-5">
                <span className="font-medium">{item.actor}</span>{" "}
                <span className="text-muted-foreground font-normal">
                  {item.action}
                </span>{" "}
                <span className="font-medium">{item.target}</span>
              </TimelineTitle>

              <ActivityActionMenu item={item} />
            </TimelineHeader>

            <TimelineContent className="flex min-w-0 flex-col items-start gap-2 pb-1">
              {item.detail && !item.ctaLabel ? (
                <p className="text-muted-foreground max-w-[60ch] text-sm leading-5">
                  {item.detail}
                </p>
              ) : null}

              {item.participants ? (
                <TimelineAvatarGroup
                  participants={item.participants}
                  extra={item.extraParticipants}
                />
              ) : null}

              {item.detail && item.ctaLabel ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-auto min-h-8 max-w-full justify-start gap-2 px-2.5 py-1.5 whitespace-normal"
                >
                  <MessageSquareIcon className="text-muted-foreground size-3.5" aria-hidden="true" />
                  <span className="min-w-0 flex-1 text-left text-sm leading-5">
                    {item.detail}
                  </span>
                  <span className="text-primary shrink-0 font-medium">
                    {item.ctaLabel}
                  </span>
                </Button>
              ) : null}

              {item.badges ? (
                <div className="flex flex-wrap gap-1.5">
                  {item.badges.map((badge) => (
                    <Badge
                      key={badge.label}
                      variant={badge.variant ?? "success-light"}
                    >
                      {badge.icon}
                      {badge.label}
                    </Badge>
                  ))}
                </div>
              ) : null}

              <EventChip
                eventDate={item.eventDate}
                eventTime={item.eventTime}
              />

              {item.progress !== undefined ? (
                <MiniProgress
                  value={item.progress}
                  variant={item.progressVariant}
                />
              ) : null}

              {item.attachments ? (
                <div className="flex max-w-full flex-wrap gap-1.5">
                  {item.attachments.map((attachment) => (
                    <AttachmentButtonGroup
                      key={attachment.name}
                      attachment={attachment}
                    />
                  ))}
                </div>
              ) : null}

              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <TimelineDate dateTime={item.dateTime} className="mb-0">
                  {item.date}
                </TimelineDate>
                {item.meta ? <MetaBadge {...item.meta} /> : null}
              </div>

              {item.rating !== undefined ? (
                <Rating rating={item.rating} size="sm" />
              ) : null}
            </TimelineContent>
          </TimelineItem>
        ))}
      </Timeline>
    </section>
  )
}