# frozen_string_literal: true

# /_apps/tasks/projects/[projectId]/completed/[itemId] — Completed task
#
# Planify: src/Widgets/ItemDetailCompleted.vala (the read-only detail pushed onto the CompletedTasks NavigationView)
#
# ── ReUI ──────────────────────────────────────────────────────────────────
#
# block   form-6
# reui    @reui/frame
# shadcn  item  field  badge  checkbox  separator  attachment  progress  button
# note    Read-only, so form-6's static Frame detail panels, not the editable sheet-9 pane used by
#         items/[itemId]: fields render as `item` rows, labels as badges, the checkbox is disabled and
#         the only action is back to the completed list.
