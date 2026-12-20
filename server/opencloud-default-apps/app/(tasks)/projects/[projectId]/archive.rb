# frozen_string_literal: true

# /_apps/tasks/projects/[projectId]/archive — Archive the project [modal]
#
# Planify: core/Objects/Project.vala (archive_project AlertDialog)
#
# The confirmation behind a project's "Archive" menu item (`Project.archive_project`, on a sidebar
# ProjectRow's context menu and absent for the Inbox): the project whose menu was used names the
# body, and on confirm it is flagged archived so it and all its tasks leave the sidebar for the
# Archived Projects dialog, with a Deck-backed project's board archived remotely as well.
# ── Planify's widget tree ──────────────────────────────────────────────────
#
# core/Objects/Project.vala
#
#   <Adw.AlertDialog>
#     heading: "Archive?"
#     body: "This will archive <name> and all its tasks."
#     responses: "cancel" -> "Cancel", "archive" -> "Archive" (destructive)
#     close_response: "cancel"
#   </Adw.AlertDialog>
#
#
# ── ReUI ──────────────────────────────────────────────────────────────────
#
# block   -
# reui    -
# shadcn  alert-dialog  button
# note    Destructive alert-dialog, project name in the body. Not offered for the Inbox.
