# frozen_string_literal: true

# /_apps/tasks/sections/[sectionId]/move — Move the section to another project [modal]
#
# Planify: src/Layouts/SectionRow.vala, src/Layouts/SectionBoard.vala (move_item via ProjectPicker.for_source)
#
# ── ReUI ────────────────────────────────────────────────────────────────────
#
# block   -
# reui    -
# shadcn  dialog  button  spinner
# note    commit only: pickers/project owns the picker list; this route takes the chosen
#         project id and re-parents the section. Do not rebuild the list here.
