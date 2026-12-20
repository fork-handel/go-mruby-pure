# frozen_string_literal: true

# /_apps/tasks/items/[itemId]/delete — Delete the task [modal]
#
# Planify: src/Layouts/ItemSidebarView.vala (delete AlertDialog)
#
# Confirms deleting one task: the item id picks the task, and nothing about it changes what is asked — the dialog is the
# same fixed two-line warning however the task was reached.
# ── Planify's widget tree ──────────────────────────────────────────────────
#
# src/Layouts/ItemSidebarView.vala
#
#   Raised by the Delete Task entry in the detail pane's header-bar menu
#   (delete_request).
#
#   <Adw.AlertDialog>
#     heading: "Are you sure you want to delete?"
#     body:    "This can not be undone"
#     responses:
#       cancel — "Cancel"
#       delete — "Delete"   (DESTRUCTIVE)
#   </Adw.AlertDialog>
#
#   On "delete" the task is deleted and the detail pane is closed, so the route
#   navigates back to the view the task was opened from, not to the task.
#
#
# ── ReUI ──────────────────────────────────────────────────────────────────
#
# block   -
# reui    -
# shadcn  alert-dialog
# note    Fixed two-line destructive confirm; cancel and delete both return to the view the task
#         was opened from, not to the task.
