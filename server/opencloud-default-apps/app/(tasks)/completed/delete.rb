# frozen_string_literal: true

# /_apps/tasks/completed/delete — Delete Completed Tasks [modal]
#
# Planify: src/Views/Filter.vala (delete-completed AlertDialog)
#
# Confirms deleting every completed task and its subtasks, reached from the Delete All Completed Tasks item in the
# Completed view's view-settings menu; the count in both the heading and the body is Store.get_items_checked ().size,
# and the delete response is the destructive one.
# ── Planify's widget tree ──────────────────────────────────
#
# src/Views/Filter.vala
#
#   <Gtk.Popover>
#     <Gtk.Box slot="child">
#       <ContextMenu.MenuItem id="delete_all_completed" />
#     </Gtk.Box>
#   </Gtk.Popover>
#
#   <Adw.AlertDialog>
#     <heading>Delete Completed Task(s)</heading>
#     <body>This will delete %d completed task(s) and their subtasks</body>
#     <response id="cancel">Cancel</response>
#     <response id="delete" appearance="destructive">Delete</response>
#   </Adw.AlertDialog>
#
#
# ── ReUI ──────────────────────────────────────────────────────────────────
#
# block   -
# reui    -
# shadcn  alert-dialog
# note    Destructive confirm, contents only. Store.get_items_checked().size is interpolated into
#         both the heading and the body; back to /completed on cancel.
