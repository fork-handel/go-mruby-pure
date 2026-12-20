# frozen_string_literal: true

# /_apps/tasks/labels/[labelId] — Label
#
# Planify: src/Views/Label/Label.vala
#
# The open tasks carrying one label, across every project and account: the label in the URL
# decides the title, its colour decides the title icon, and the view's sort-and-filter state
# decides which of those tasks are shown, in what order, and whether the list is replaced by
# an empty page saying there are no tasks or that none match the filters.
# ── Planify's widget tree ──────────────────────────────────────────────────
#
# src/Views/Label/Label.vala
#
#   <Adw.Bin>
#     <Adw.ToolbarView>
#       <HeaderBar id="headerbar">
#         <Gtk.Overlay>
#           <Gtk.MenuButton id="view_setting_button">
#             <Gtk.Popover>
#               <ItemSortFilter />
#             </Gtk.Popover>
#           </Gtk.MenuButton>
#           <Gtk.Revealer id="indicator_revealer" slot="overlay">
#             <Gtk.Grid />
#           </Gtk.Revealer>
#         </Gtk.Overlay>
#       </HeaderBar>
#       <Gtk.Overlay slot="content">
#         <Gtk.ScrolledWindow>
#           <Adw.Clamp>
#             <Gtk.Box>
#               <Gtk.Box>
#                 <Gtk.Image id="title_icon" />
#                 <Gtk.Label id="title_label" />
#               </Gtk.Box>
#               <FilterFlowBox id="filters_flowbox" />
#               <Gtk.Stack id="listbox_stack">
#                 <Adw.Bin name="listbox">
#                   <Gtk.ListBox id="listbox">
#                     <ItemRow />
#                   </Gtk.ListBox>
#                 </Adw.Bin>
#                 <Adw.StatusPage id="listbox_placeholder" name="placeholder" />
#               </Gtk.Stack>
#             </Gtk.Box>
#           </Adw.Clamp>
#         </Gtk.ScrolledWindow>
#         <MagicButton slot="overlay" />
#       </Gtk.Overlay>
#     </Adw.ToolbarView>
#   </Adw.Bin>
#
#
# ── ReUI ────────────────────────────────────────────────────
#
# block   data-grid-grouping-1
# reui    @reui/data-grid  @reui/filters
# shadcn  checkbox  badge  avatar  popover  toggle-group  empty  button
# note    task rows, not label rows: the shared ItemRow grid. Title icon tinted by the label's
#         colour, filters_flowbox is @reui/filters chips, and empty carries both StatusPage
#         copies (no tasks vs none matching the filters).
