# frozen_string_literal: true

# /_apps/tasks/sections/[sectionId]/delete — Delete the section [modal]
#
# Planify: core/Objects/Section.vala (delete_section AlertDialog)
#
# Confirming the irreversible deletion of a section and its tasks: the section's own
# name is interpolated into the heading, and the destructive response deletes it on
# its project's backend first (Todoist, CalDAV, a Deck stack) before removing it from
# the store.
# ── Planify's widget tree ──────────────────────────────────────────────────
#
# core/Objects/Section.vala (delete_section)
#
#   <Adw.AlertDialog>
#     heading:   "Delete Section %s"   (the section name)
#     body:      "This can not be undone"
#     responses: "cancel" -> Cancel
#                "delete" -> Delete    (destructive)
#   </Adw.AlertDialog>
#
#
# ── ReUI ───────────────────────────────────────────────────────────────────
#
# block   -
# reui    -
# shadcn  alert-dialog
# note    destructive response only; section name interpolated into the heading.
