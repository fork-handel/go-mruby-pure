# frozen_string_literal: true

# /_apps/tasks/projects/[projectId]/completed/delete — Delete All Completed Tasks [modal]
#
# Planify: src/Dialogs/CompletedTasks.vala (delete-all AlertDialog)
#
# The confirmation behind the Completed Tasks dialog's bottom-bar button: the count comes from
# `Services.Store.get_items_checked_by_project` at the moment the button is pressed, so the body is
# pluralised over that number and names the project, and on confirm every one of those tasks is
# deleted along with its sub-tasks.
# ── Planify's widget tree ──────────────────────────────────────────────────
#
# src/Dialogs/CompletedTasks.vala
#
#   <Adw.AlertDialog>
#     heading: "Delete All Completed Tasks"
#     body: "This will delete <n> completed task(s) and their subtasks from project <name>"
#     responses: "cancel" -> "Cancel", "delete" -> "Delete" (destructive)
#   </Adw.AlertDialog>
#
#
# ── ReUI ──────────────────────────────────────────────────────────────────
#
# block   -
# reui    -
# shadcn  alert-dialog  button
# note    Destructive alert-dialog; body pluralised over the live checked-item count for the project.
