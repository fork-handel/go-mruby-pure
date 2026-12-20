# frozen_string_literal: true

# /_apps/tasks/projects/[projectId]/board — Project, board view
#
# Planify: src/Views/Project/Board.vala, src/Layouts/SectionBoard.vala, src/Layouts/ItemBoard.vala
#
# The same project as kanban columns, one column per section scrolling horizontally, each
# holding its tasks as cards; the project's sections, its sort order and its filters decide
# the columns and their contents.
# ── Planify's widget tree ──────────────────────────────────────────────────
#
# src/Views/Project/Board.vala
#
#   <Adw.Bin>
#     <Gtk.Box id="content_box">
#       <Gtk.Box id="title_box">
#         <IconColorProject id="icon_project" />
#         <Gtk.Label id="title_label" />
#       </Gtk.Box>
#       <EditableTextView id="description_widget" />
#       <Gtk.Revealer id="due_revealer">
#         <Gtk.Box id="due_content">
#           <Gtk.Separator />
#           <Gtk.Box id="due_box">                       <!-- click opens <DatePicker> -->
#             <Gtk.Image id="due_image" />
#             <Gtk.Label id="due_label" />
#             <Gtk.Label id="days_left_label" />
#           </Gtk.Box>
#           <Gtk.Separator />
#         </Gtk.Box>
#       </Gtk.Revealer>
#       <FilterFlowBox id="filters" />
#       <PinnedItemsBox id="pinned_items_flowbox" />
#       <Gtk.Stack id="flowbox_placeholder_stack">
#         <ScrolledWindow id="flowbox_scrolled">
#           <Adw.Bin id="flowbox_grid">
#             <Gtk.FlowBox id="flowbox">
#               <SectionBoard id="inbox_board" />        <!-- the "(No Section)" column -->
#               <SectionBoard />                         <!-- one per section -->
#             </Gtk.FlowBox>
#           </Adw.Bin>
#         </ScrolledWindow>
#         <Adw.StatusPage id="deck_placeholder" />
#       </Gtk.Stack>
#     </Gtk.Box>
#   </Adw.Bin>
#
# src/Layouts/SectionBoard.vala
#
#   <Gtk.FlowBoxChild>
#     <Gtk.Box id="content_box">
#       <Gtk.Box id="header_box">
#         <Gtk.Grid id="widget_color" />
#         <Gtk.Label id="name_label" />
#         <Gtk.Label id="count_label" />
#         <Gtk.MenuButton id="menu_button" />
#       </Gtk.Box>
#       <Gtk.Revealer id="description_revealer">
#         <Gtk.Label id="description_label" />
#       </Gtk.Revealer>
#       <ScrolledWindow id="items_scrolled">
#         <Gtk.Box id="listbox_target">
#           <Gtk.ListBox id="listbox">
#             <ItemBoard />                              <!-- one per open task -->
#           </Gtk.ListBox>
#           <Gtk.Button id="add_button">
#             <Gtk.Box id="add_button_box">
#               <Gtk.Image />
#               <Gtk.Label />
#             </Gtk.Box>
#           </Gtk.Button>
#           <Gtk.Revealer id="checked_revealer">
#             <Gtk.Box id="checked_listbox_container">
#               <Gtk.ListBox id="checked_listbox">
#                 <ItemBoard />                          <!-- one per completed task, paged -->
#               </Gtk.ListBox>
#               <Gtk.Revealer id="load_more_button_revealer">
#                 <Gtk.Button id="load_more_button" />
#               </Gtk.Revealer>
#             </Gtk.Box>
#           </Gtk.Revealer>
#         </Gtk.Box>
#       </ScrolledWindow>
#     </Gtk.Box>
#   </Gtk.FlowBoxChild>
#
#   <!-- menu_button's popover -->
#   <Gtk.Popover>
#     <Gtk.Box>
#       <ContextMenu.MenuItem id="add_item" />
#       <ContextMenu.MenuSeparator />
#       <ContextMenu.MenuItem id="edit_item" />            <!-- opens the edit-section dialog -->
#       <ContextMenu.MenuItem id="move_item" />            <!-- opens <ProjectPicker> -->
#       <ContextMenu.MenuItem id="manage_item" />          <!-- opens the manage-section-order dialog -->
#       <ContextMenu.MenuItem id="duplicate_item" />
#       <ContextMenu.MenuSeparator />
#       <ContextMenu.MenuItem id="show_completed_item" />  <!-- opens the completed-tasks dialog -->
#       <ContextMenu.MenuSeparator />
#       <ContextMenu.MenuItem id="archive_item" />
#       <ContextMenu.MenuItem id="delete_item" />
#     </Gtk.Box>
#   </Gtk.Popover>
#
# src/Layouts/ItemBase.vala
#
#   <!-- the shared base of <ItemRow> and <ItemBoard>: a bare selectable list row that
#        carries the task, with no widgets of its own -->
#   <Gtk.ListBoxRow />
#
# src/Layouts/ItemBoard.vala
#
#   <!-- the card has no inline editing and no expanded detail: clicking it opens
#        <ItemSidebarView>, so everything below is read-only summary -->
#   <Layouts.ItemBase>
#     <Gtk.Revealer id="main_revealer">
#       <Gtk.ScrolledWindow>
#         <Gtk.Box id="v_box">
#           <Gtk.Revealer id="motion_top_revealer">
#             <Gtk.Grid id="motion_top_grid" />
#           </Gtk.Revealer>
#           <Gtk.Overlay>
#             <Adw.Bin id="card_widget">
#               <Gtk.Box id="handle_grid">
#                 <Gtk.Box id="content_box">
#                   <Gtk.Revealer id="checked_button_revealer">
#                     <Gtk.CheckButton id="checked_button" />
#                   </Gtk.Revealer>
#                   <Gtk.Label id="content_label" />
#                   <Gtk.Revealer id="select_revealer">
#                     <Gtk.CheckButton id="select_checkbutton" />
#                   </Gtk.Revealer>
#                 </Gtk.Box>
#                 <Gtk.Revealer id="description_revealer">
#                   <Gtk.Label id="description_label" />
#                 </Gtk.Revealer>
#                 <Gtk.Revealer id="deadline_revealer">
#                   <Gtk.Box id="deadline_box">
#                     <Gtk.Image />
#                     <Gtk.Label id="deadline_label" />
#                   </Gtk.Box>
#                 </Gtk.Revealer>
#                 <Gtk.Revealer id="footer_revealer">
#                   <Gtk.Box id="footer_box">
#                     <Gtk.Revealer id="due_box_revealer">
#                       <Gtk.Box id="due_box">
#                         <Gtk.Label id="due_label" />
#                         <Gtk.Revealer id="repeat_revealer">
#                           <Gtk.Image />
#                         </Gtk.Revealer>
#                       </Gtk.Box>
#                     </Gtk.Revealer>
#                     <LabelsSummary id="labels_summary" />
#                     <Gtk.Revealer id="reminder_revealer">
#                       <Gtk.Box id="reminder_box">
#                         <Gtk.Image />
#                         <Gtk.Label id="reminder_count" />
#                       </Gtk.Box>
#                     </Gtk.Revealer>
#                     <Gtk.Revealer id="subtaks_revealer">
#                       <Adw.Bin id="subtaks_container">
#                         <Gtk.Label id="subtaks_label" />
#                       </Adw.Bin>
#                     </Gtk.Revealer>
#                   </Gtk.Box>
#                 </Gtk.Revealer>
#               </Gtk.Box>
#             </Adw.Bin>
#             <Gtk.Revealer id="hide_loading_revealer" slot="overlay">
#               <LoadingButton id="hide_loading_button" />
#             </Gtk.Revealer>
#           </Gtk.Overlay>
#         </Gtk.Box>
#       </Gtk.ScrolledWindow>
#     </Gtk.Revealer>
#   </Layouts.ItemBase>
#
#   <!-- right-click on the card -->
#   <Gtk.Popover id="menu_handle_popover">
#     <Gtk.Box>
#       <ContextMenu.MenuItem id="complete_item" />
#       <ContextMenu.MenuItem id="edit_item" />            <!-- opens <ItemSidebarView> -->
#       <ContextMenu.MenuSeparator />
#       <ContextMenu.MenuItem id="today_item" />
#       <ContextMenu.MenuItem id="tomorrow_item" />
#       <ContextMenu.MenuItem id="no_date_item" />
#       <ContextMenu.MenuSeparator />
#       <ContextMenu.MenuItem id="pinboard_item" />
#       <ContextMenu.MenuItem id="move_item" />            <!-- opens <ProjectPicker> -->
#       <ContextMenu.MenuItem id="labels_item" />          <!-- opens <LabelPicker> -->
#       <ContextMenu.MenuSeparator />
#       <ContextMenu.MenuItem id="add_item" />
#       <ContextMenu.MenuItem id="duplicate_item" />
#       <ContextMenu.MenuSeparator />
#       <ContextMenu.MenuItem id="delete_item" />
#     </Gtk.Box>
#   </Gtk.Popover>
#
#
# ── ReUI ──────────────────────────────────────────────────────────────────
#
# block   kanban-board-5
# reui    @reui/kanban  @reui/badge
# shadcn  card  item  progress  checkbox  context-menu  button  empty
# note    sections are kanban columns keyed by section id (the "(No Section)" column is a null
#         section_id), ItemBoard is the TaskCard. Writes go in `onValueCommit` only — one call per
#         drop, with `previousValue` for the Sonner rollback; `onValueChange` is drag-local state
#         and must not post. A card landing in another column is PATCH /items/[itemId] (section_id),
#         a reorder inside one is POST /items/order, a column drag is
#         POST /projects/[projectId]/sections/order. Drag lives on KanbanItemHandle /
#         KanbanColumnHandle, so name, count and menu_button stay outside the handle.
