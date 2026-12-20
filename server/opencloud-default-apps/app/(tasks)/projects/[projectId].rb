# frozen_string_literal: true

# /_apps/tasks/projects/[projectId] — Project
#
# Planify: src/Views/Project/Project.vala, src/Layouts/HeaderBar.vala
#
# The shell around one project: it owns the header bar, the list/board switcher, the
# sort/filter menu and the project action menu, and `project.view_style` decides which of
# the two child views is mounted inside it.
# ── Planify's widget tree ──────────────────────────────────────────────────
#
# src/Views/Project/Project.vala
#
#   <Adw.Bin>
#     <Adw.ToolbarView id="toolbar_view">
#       <HeaderBar id="headerbar" slot="top-bar">
#         <Gtk.Overlay slot="end">
#           <Gtk.MenuButton id="view_setting_button" />
#           <Gtk.Revealer id="indicator_revealer" slot="overlay">
#             <Gtk.Grid id="indicator_grid" />
#           </Gtk.Revealer>
#         </Gtk.Overlay>
#         <Gtk.MenuButton id="menu_button" slot="end" />
#         <Gtk.Revealer id="calendar_sync_revealer" slot="end">
#           <Gtk.Overlay>
#             <Gtk.Button id="calendar_sync_button" />
#             <Adw.Bin id="calendar_sync_indicator" slot="overlay" />
#           </Gtk.Overlay>
#         </Gtk.Revealer>
#       </HeaderBar>
#       <MultiSelectToolbar id="multiselect_toolbar" slot="bottom-bar" />
#       <Gtk.Overlay id="content_overlay" slot="content">
#         <Adw.ViewStack id="project_stack">
#           <Gtk.Revealer id="project_view_revealer">
#             <List />                   <!-- or <Board />; see projects/[projectId]/list and /board -->
#           </Gtk.Revealer>
#           <Adw.Spinner id="loading_spinner" />
#         </Adw.ViewStack>
#         <MagicButton slot="overlay" />
#       </Gtk.Overlay>
#     </Adw.ToolbarView>
#   </Adw.Bin>
#
#   <!-- view_setting_button's popover: the view switcher, the sort menu and the filters -->
#   <Gtk.Popover>
#     <Gtk.Box>
#       <Adw.ToggleGroup id="view_group">
#         <Adw.Toggle id="list_toggle" />
#         <Adw.Toggle id="board_toggle" />
#       </Adw.ToggleGroup>
#       <Gtk.Label />
#       <ContextMenu.MenuPicker id="sorted_by_item" />
#       <ContextMenu.MenuSwitch id="sort_order_item" />
#       <ContextMenu.MenuSeparator />
#       <Gtk.Label />
#       <ContextMenu.MenuPicker id="due_date_item" />
#       <ContextMenu.MenuCheckPicker id="priority_filter" />
#       <ContextMenu.MenuItem id="labels_filter" />        <!-- opens <LabelPicker> -->
#       <ContextMenu.MenuSeparator />
#       <Gtk.Box>
#         <ContextMenu.MenuSwitch id="show_completed_item" />
#         <Gtk.Button id="show_completed_item_button" />   <!-- opens the completed-tasks dialog -->
#       </Gtk.Box>
#     </Gtk.Box>
#   </Gtk.Popover>
#
#   <!-- menu_button's popover: the project actions -->
#   <Gtk.Popover>
#     <Gtk.Box>
#       <ContextMenu.MenuItem id="edit_item" />            <!-- opens the edit-project dialog -->
#       <ContextMenu.MenuItem id="schedule_item" />        <!-- opens <DatePicker> -->
#       <ContextMenu.MenuItem id="duplicate_item" />
#       <ContextMenu.MenuSeparator />
#       <ContextMenu.MenuItem id="add_section_item" />     <!-- opens the new-section dialog -->
#       <ContextMenu.MenuItem id="manage_sections" />      <!-- opens the manage-section-order dialog -->
#       <ContextMenu.MenuItem id="calendar_sync_item" />   <!-- dropped: Evolution, no syncing -->
#       <ContextMenu.MenuSeparator />
#       <ContextMenu.MenuItem id="select_item" />
#       <ContextMenu.MenuItem id="paste_item" />
#       <ContextMenu.MenuItem id="expand_all_item" />
#       <ContextMenu.MenuSeparator />
#       <ContextMenu.MenuItem id="archive_item" />         <!-- opens the archive-project dialog -->
#       <ContextMenu.MenuItem id="delete_item" />          <!-- opens the delete-project dialog -->
#     </Gtk.Box>
#   </Gtk.Popover>
#
#   <!-- right-click anywhere in the view -->
#   <Gtk.Popover id="context_menu">
#     <Gtk.Box>
#       <ContextMenu.MenuItem id="add_task_item" />
#       <ContextMenu.MenuItem id="add_section_item" />
#     </Gtk.Box>
#   </Gtk.Popover>
#
# src/Layouts/HeaderBar.vala
#
#   <Adw.Bin>
#     <Adw.HeaderBar id="headerbar">
#       <Gtk.Button id="sidebar_button" slot="start" />
#       <Gtk.Revealer id="back_button_revealer" slot="start">
#         <Gtk.Button id="back_button" />
#       </Gtk.Revealer>
#       <Gtk.Revealer id="title_box_revealer" slot="title">
#         <Gtk.Box>
#           <Gtk.Label id="title_label" />
#           <Gtk.Revealer id="subtitle_revealer">
#             <Gtk.Label id="subtitle_label" />
#           </Gtk.Revealer>
#         </Gtk.Box>
#       </Gtk.Revealer>
#     </Adw.HeaderBar>
#   </Adw.Bin>
#
#
# ── ReUI ──────────────────────────────────────────────────────────────────
#
# block   app-shell-14
# reui    @reui/filters
# shadcn  toggle-group  popover  dropdown-menu  context-menu  select  switch  spinner  breadcrumb
# note    app-shell-14's tab track and Sort/View/Filter toolbar come from the layout slots; this
#         route only fills them — view_group is a `toggle-group` linking list/board/gantt, the
#         view_setting_button popover is `@reui/filters` (sort key + order, due-date, priority,
#         labels, show-completed) writing URL state, and menu_button/context_menu are
#         `dropdown-menu`. Each menu item navigates to its own route; the inline writes are
#         PATCH /projects/[projectId] (view_style, sort, due date) and the child views own drops.
