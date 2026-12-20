# frozen_string_literal: true

# /_apps/tasks/sections/[sectionId] — Update or delete a section [action]
#
# Planify: src/Dialogs/Section.vala (submit), src/Layouts/SectionRow.vala (section.collapsed persists through
# update_local, so collapse is server state)
#
# ── ReUI ────────────────────────────────────────────────────────────────────
#
# block   -
# reui    -
# shadcn  -
# note    posted by the section context menu's Rename/Delete (SectionRow, SectionBoard) and by the
#         SectionRow collapse chevron, from projects/[projectId]/list and /board.
