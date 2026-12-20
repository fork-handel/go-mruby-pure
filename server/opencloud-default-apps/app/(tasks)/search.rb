# frozen_string_literal: true

# /_apps/tasks/search — Quick Find [modal]
#
# Planify: src/Dialogs/QuickFind/QuickFind.vala, src/Dialogs/QuickFind/QuickFindItem.vala,
# src/Dialogs/QuickFind/QuickFindFactory.vala, src/Dialogs/QuickFind/QuickFindSectionSorter.vala,
# src/Dialogs/QuickFind/Synapse.vala
#
# One flat searchable index of everything — the fifteen built-in filters, then every
# project, section, item and label — where the typed pattern decides both what survives
# the filter (filter name or keywords; item content or description, with a ±30-character
# snippet when only the description matched; a section also matches its project's name)
# and whether the stack shows the result list or the placeholder, since an empty entry
# matches nothing.
# ── Planify's widget tree ──────────────────────────────────────────────────
#
# src/Dialogs/QuickFind/QuickFind.vala
#
#   <Adw.Dialog>
#     <Adw.ToolbarView slot="child">
#       <Adw.HeaderBar>
#         <Gtk.Box slot="title">
#           <Gtk.SearchEntry id="search_entry" />
#           <Gtk.Button />
#         </Gtk.Box>
#       </Adw.HeaderBar>
#       <Gtk.Stack id="stack" slot="content">
#         <Gtk.Grid slot="placeholder">
#           <Gtk.Label />
#         </Gtk.Grid>
#         <Gtk.ScrolledWindow slot="list">
#           <Gtk.ListView id="list_view" slot="child" />
#         </Gtk.ScrolledWindow>
#       </Gtk.Stack>
#       <Gtk.Revealer id="results_count_revealer" slot="bottom-bar">
#         <Gtk.Label id="results_count_label" />
#       </Gtk.Revealer>
#     </Adw.ToolbarView>
#   </Adw.Dialog>
#
# src/Dialogs/QuickFind/QuickFindFactory.vala
#
#   header factory
#
#     <Gtk.ListHeader>
#       <Gtk.Label />
#     </Gtk.ListHeader>
#
#   list item factory — one Gtk.Grid per row, filled by the bind branch for the row's type
#
#     <Gtk.ListItem>
#       <Gtk.Grid>
#
#         project
#           <IconColorProject />
#           <Gtk.Label />
#
#         section
#           <Gtk.Image />
#           <Gtk.Label />
#           <Gtk.Label />
#
#         item
#           <Gtk.CheckButton />
#           <Gtk.Label />
#           <Gtk.Label />
#           <Gtk.Label />
#
#         label
#           <Gtk.Grid />
#           <Gtk.Label />
#
#         priority
#           <Gtk.Image />
#           <Gtk.Label />
#
#         filter
#           <Gtk.Image />
#           <Gtk.Label />
#
#       </Gtk.Grid>
#     </Gtk.ListItem>
#
# QuickFindItem.vala is the row model (base object, pattern, matched_description,
# description_snippet), QuickFindSectionSorter.vala the section sorter that groups rows in
# the order filter, project, section, item, label, and Synapse.vala the regex matcher
# behind the bold highlighting; none of the three builds widgets.
#
#
# ── ReUI ──────────────────────────────────────────────────────────────────
#
# block   -
# reui    -
# shadcn  command  dialog  empty  badge  checkbox  scroll-area
# note    no command-palette block exists, only the c-command-* examples; one CommandGroup per
#         QuickFindSectionSorter section, CommandEmpty for the placeholder stack child.
