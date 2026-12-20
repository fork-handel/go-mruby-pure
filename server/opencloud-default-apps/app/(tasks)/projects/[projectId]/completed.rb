# frozen_string_literal: true

# /_apps/tasks/projects/[projectId]/completed — Completed Tasks [modal]
#
# Planify: src/Dialogs/CompletedTasks.vala, src/Widgets/CompletedTaskRow.vala
#
# Every completed task in one project, newest first: the rows are `project.items_checked` with
# sub-tasks skipped, grouped under a relative-date header taken from each task's `completed_at`, and
# what is listed is narrowed either by the search entry's text over task content or by the filter
# menu's Section pick (the two are exclusive — searching clears the section filter); unticking a row
# un-completes the task, activating a row pushes the read-only task detail page onto the dialog's
# own NavigationView, and the bottom bar's "Delete All Completed Tasks" is insensitive while the
# list is empty.
# ── Planify's widget tree ──────────────────────────────────────────────────
#
# src/Dialogs/CompletedTasks.vala
#
#   <Adw.Dialog>
#     <Adw.NavigationView id="navigation_view">
#       <Adw.NavigationPage id="main_page">
#         <Adw.ToolbarView>
#           <Adw.HeaderBar />
#           <Adw.Clamp slot="content">
#             <Gtk.Box id="content_box">
#               <Gtk.Box id="search_entry_box">
#                 <Gtk.SearchEntry id="search_entry" />
#                 <Gtk.MenuButton id="filter_button">
#                   <Gtk.Popover>
#                     <Gtk.Box id="menu_box">
#                       <Gtk.Label />
#                       <ContextMenu.MenuPicker />
#                     </Gtk.Box>
#                   </Gtk.Popover>
#                 </Gtk.MenuButton>
#               </Gtk.Box>
#               <FilterFlowBox id="filters_flowbox" />
#               <Gtk.ScrolledWindow id="listbox_scrolled">
#                 <Gtk.ListBox id="listbox">
#                   <CompletedTaskRow />
#                   <Gtk.Box slot="header" />
#                   <Gtk.Label slot="placeholder" />
#                 </Gtk.ListBox>
#               </Gtk.ScrolledWindow>
#             </Gtk.Box>
#           </Adw.Clamp>
#           <Gtk.Button id="remove_all" slot="bottom-bar" />
#         </Adw.ToolbarView>
#       </Adw.NavigationPage>
#       <ItemDetailCompleted />
#     </Adw.NavigationView>
#   </Adw.Dialog>
#
# src/Widgets/CompletedTaskRow.vala
#
#   <Gtk.ListBoxRow>
#     <Gtk.Revealer id="main_revealer">
#       <Adw.Bin id="card">
#         <Gtk.Box id="h_box">
#           <Gtk.Box id="v_box">
#             <Gtk.Box id="content_box">
#               <Gtk.CheckButton id="checked_button" />
#               <Gtk.Label id="content_label" />
#             </Gtk.Box>
#             <Gtk.Box id="bottom_box">
#               <Gtk.Label id="section_label" />
#               <Gtk.Label />
#               <Gtk.Label id="subitems_label" />
#             </Gtk.Box>
#           </Gtk.Box>
#           <LoadingButton id="loading_button" />
#         </Gtk.Box>
#       </Adw.Bin>
#     </Gtk.Revealer>
#   </Gtk.ListBoxRow>
#
#
# ── ReUI ──────────────────────────────────────────────────────────────────
#
# block   data-grid-grouping-1  data-grid-filtering-1
# reui    @reui/data-grid  @reui/filters
# shadcn  dialog  input-group  badge  popover  radio-group  checkbox  button  spinner  empty  separator
# note    Grouping gives the relative-date `collapsible` headers over completed_at; the filter bar gives
#         the search input-group and the Section pick (`popover` + `radio-group`), mutually exclusive, with
#         active picks as badge chips. Row `checkbox` un-completes; `empty` is the placeholder and disables
#         the bottom-bar Delete All button.
