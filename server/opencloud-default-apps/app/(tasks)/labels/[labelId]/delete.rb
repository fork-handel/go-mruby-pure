# frozen_string_literal: true

# /_apps/tasks/labels/[labelId]/delete — Delete the label [modal]
#
# Planify: core/Objects/Label.vala (delete_label AlertDialog)
#
# Confirming the deletion of one label, reached from the label row's context menu: the label's
# name is interpolated into the heading, and the destructive response deletes it from the store
# — first unsetting it from every task it is on for a CalDAV source, or sending the delete to
# Todoist for a Todoist one.
# ── Planify's widget tree ──────────────────────────────────────────────────
#
# core/Objects/Label.vala
#
#   <Adw.AlertDialog>
#     heading: "Delete Label %s" (the label's name)
#     body:    "This can not be undone"
#     responses:
#       "cancel" — Cancel
#       "delete" — Delete (destructive)
#   </Adw.AlertDialog>
#
#
# ── ReUI ────────────────────────────────────────────────────
#
# block   -
# reui    -
# shadcn  alert-dialog  button
# note    the label's name interpolated into the heading, one destructive action that deletes
#         it; the same confirm the block ships, reached from the row's dropdown-menu.
