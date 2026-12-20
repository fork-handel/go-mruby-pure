# frozen_string_literal: true

# /_apps/tasks/sections/[sectionId]/completed — Completed Tasks in this section [modal]
#
# Planify: src/Dialogs/CompletedTasks.vala reached with add_update_filter(section) from src/Layouts/SectionRow.vala
#
# ── ReUI ────────────────────────────────────────────────────────────────────
#
# block   data-grid-grouping-1
# reui    @reui/data-grid
# shadcn  dialog  checkbox  badge  input-group  empty
# note    same CompletedTasks list as the project-wide one, pre-filtered to this section;
#         grouped by completion date, search in the header.
