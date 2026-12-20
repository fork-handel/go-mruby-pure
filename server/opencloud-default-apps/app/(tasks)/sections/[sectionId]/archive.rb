# frozen_string_literal: true

# /_apps/tasks/sections/[sectionId]/archive — Archive the section [modal]
#
# Planify: core/Objects/Section.vala (archive_section AlertDialog)
#
# Confirming that a section and everything in it is archived rather than deleted: the
# section's name is interpolated into the body text, and the destructive response sets
# is_archived and archives it in the store, from where the archived list in the manage
# sections dialog can unarchive it again.
# ── Planify's widget tree ──────────────────────────────────────────────────
#
# core/Objects/Section.vala (archive_section)
#
#   <Adw.AlertDialog>
#     heading:        "Archive?"
#     body:           "This will archive %s and all its tasks."   (the section name)
#     responses:      "cancel"  -> Cancel
#                     "archive" -> Archive   (destructive)
#     close_response: "cancel"
#   </Adw.AlertDialog>
#
#
# ── ReUI ───────────────────────────────────────────────────────────────────
#
# block   -
# reui    -
# shadcn  alert-dialog
# note    same shape as delete.rb, destructive Archive response; unarchive is reached from
#         projects/[projectId]/sections/order.
