# frozen_string_literal: true

# /_apps/tasks/projects/[projectId]/export — Export the project as a PDF [api]
#
# Planify: src/Services/ExportService.vala, src/Layouts/ProjectRow.vala (export action)
#
# Answers with the PDF bytes for one project; the project id is all the caller supplies,
# and everything in the file comes from the stored project.
#
# ExportService.export_project_pdf (src/Services/ExportService.vala) draws onto an A4
# Cairo PDF surface with a 50pt margin, advancing a single y cursor and calling
# surface.show_page () whenever it runs past the bottom: the project name in bold 24pt,
# then its description, then its deadline, then the tasks with no section, then each
# section in section_order as a bold 11pt heading followed by its tasks. Every task is one
# Pango markup line — "- [ ]" / "- [x]" checkbox, a bracketed relative due date, the
# content (grey when checked), a "(Pn)" priority tag in the priority's colour, a deadline
# suffix, then each label in its own colour — with the description indented beneath it and
# sub-items recursed at a deeper indent.
#
# The caller (src/Layouts/ProjectRow.vala, the "Export as PDF" item in the project row's
# right-click menu) asks only for a destination: a Gtk.FileDialog save prompt seeded with
# "<project name>.pdf", then a toast with an "Open" button for the written file.
#
#
# ── ReUI ──────────────────────────────────────────────────────────────────
#
# block   -
# reui    -
# shadcn  -
# note    No UI; the caller is the project row's dropdown-menu item, which links straight here.
