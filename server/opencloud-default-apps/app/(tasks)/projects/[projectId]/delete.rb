# frozen_string_literal: true

# /_apps/tasks/projects/[projectId]/delete — Delete the project [modal]
#
# Planify: core/Objects/Project.vala (delete_project AlertDialog)
#
# The confirmation behind a project's "Delete Project" menu item (`Project.delete_project`, reached
# from a sidebar ProjectRow's context menu, the project view's menu, or an archived project's row):
# the project whose menu was used names the heading, and on confirm it is deleted from its backend
# first — Todoist, CalDAV, or a Deck board — and only removed from the local store once that call
# comes back, with a failure reported as an error toast.
# ── Planify's widget tree ──────────────────────────────────────────────────
#
# core/Objects/Project.vala
#
#   <Adw.AlertDialog>
#     heading: "Delete Project <name>?"
#     body: "This can not be undone"
#     responses: "cancel" -> "Cancel", "delete" -> "Delete" (destructive)
#     close_response: "cancel"
#   </Adw.AlertDialog>
#
#
# ── ReUI ──────────────────────────────────────────────────────────────────
#
# block   -
# reui    -
# shadcn  alert-dialog  button  spinner
# note    Destructive alert-dialog naming the project; confirm waits on the backend delete, so the
#         confirm button carries the spinner and failures surface as a `sonner` toast.
