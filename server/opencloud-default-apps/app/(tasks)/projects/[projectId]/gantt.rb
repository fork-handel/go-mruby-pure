# frozen_string_literal: true

# /_apps/tasks/projects/[projectId]/gantt — Project, timeline view
#
# Planify: no counterpart — a third view mode beside List and Board, added on top of parity.
#
# Planify's project header switches List/Board through an Adw.ToggleGroup
# (src/Views/Project/Project.vala); this adds a third toggle. The data it needs already exists on
# the item: due_date is the bar start, deadline the bar end, the section is the parent row, and
# subtask completion is the progress fill. Tasks carrying a due date but no deadline have no span,
# so the view has to decide what a one-day bar looks like.
#
# ReUI: @reui/gantt (vendored at frontend/components/reui/gantt/), @reui/gantt-1 for the block.
# Bars are {id, title, start, end, color, progress, resourceId}, attached to tree rows by
# resourceId. Writes go through onEventUpdate (the commit gate) and canDropEvent (live validation),
# which are the hooks for PATCH /items/[itemId] — not onEventsChange, which fires mid-gesture.
#
# ── ReUI ──────────────────────────────────────────────────────────────────
#
# block   gantt-1
# reui    @reui/gantt  @reui/badge
# shadcn  resizable  card  dialog  select  calendar  checkbox  context-menu  tooltip
# note    sections are the tree resources, items are bars attached by `resourceId`; subtask
#         completion is `progress`. Every drag/resize commits in `onEventUpdate` with
#         `canDropEvent` validating live — PATCH /items/[itemId] (due_date = start, deadline = end,
#         resourceId = section_id); `onEventsChange` fires mid-gesture and must not post. Row drag
#         is `onResourceReorder` -> POST /projects/[projectId]/sections/order.
#
# THE BACKEND IS VIKUNJA, WHICH HAS A GANTT VIEW OF ITS OWN, so this is not a view bolted onto a
# model that cannot feed it — the fields exist natively (see docs/parity/planify.md, "Vikunja"):
#   - `start_date` and `end_date` are the bar, distinct from `due_date`. A real span, not synthetic.
#   - `percent_done` is the progress fill, stored and writable, so the progress drag commits.
#   - task relations (`add_relation(kind, other)`) are the dependency arrows and the critical path.
#   - `position` plus the `reposition` endpoint is row order.
# A Vikunja project view is a server entity with an id and a `view_kind`, so this route resolves to
# the project's gantt view rather than being a client-side toggle.
