# frozen_string_literal: true

# /_apps/tasks/projects/[projectId]/list — Project, list view
#
# Planify: src/Views/Project/List.vala, src/Layouts/SectionRow.vala, src/Layouts/ItemRow.vala
#
# The project's tasks as one vertical list of sections, each section holding its open rows
# and (when the project shows completed) a paged list of checked rows; the project's
# sections, its sort order and its filters decide what appears and in what order.
# ── Planify's widget tree ──────────────────────────────────────────────────
#
# src/Views/Project/List.vala
#
#   <Adw.Bin>
#     <ScrolledWindow id="scrolled_window">
#       <Adw.Clamp>
#         <Gtk.Box id="content_box">
#           <Gtk.Box id="title_box">
#             <IconColorProject id="icon_project" />
#             <Gtk.Label id="title_label" />
#           </Gtk.Box>
#           <EditableTextView id="description_widget" />
#           <Gtk.Revealer id="due_revealer">
#             <Gtk.Box id="due_content">
#               <Gtk.Separator />
#               <Gtk.Box id="due_box">                   <!-- click opens <DatePicker> -->
#                 <Gtk.Image id="due_image" />
#                 <Gtk.Label id="due_label" />
#                 <Gtk.Label id="days_left_label" />
#               </Gtk.Box>
#               <Gtk.Separator />
#             </Gtk.Box>
#           </Gtk.Revealer>
#           <FilterFlowBox id="filters" />
#           <PinnedItemsBox id="pinned_items_flowbox" />
#           <Gtk.Stack id="listbox_placeholder_stack">
#             <Gtk.ListBox id="listbox">
#               <SectionRow id="inbox_section" />        <!-- the "(No Section)" row -->
#               <SectionRow />                           <!-- one per section -->
#             </Gtk.ListBox>
#             <Adw.StatusPage id="listbox_placeholder" />
#           </Gtk.Stack>
#         </Gtk.Box>
#       </Adw.Clamp>
#     </ScrolledWindow>
#   </Adw.Bin>
#
# src/Layouts/SectionRow.vala
#
#   <Gtk.ListBoxRow>
#     <Gtk.Revealer id="content_revealer">
#       <Gtk.Box id="content_box">
#         <Adw.Bin id="handle_grid">
#           <Gtk.Revealer id="sectionrow_revealer">
#             <Gtk.Box id="sectionrow_box">
#               <Gtk.Revealer id="hide_subtask_revealer">
#                 <Gtk.Button id="hide_subtask_button">
#                   <Gtk.Image />
#                 </Gtk.Button>
#               </Gtk.Revealer>
#               <Gtk.Label id="name_label" />            <!-- double click opens the edit-section dialog -->
#               <Gtk.Label id="count_label" />
#               <Gtk.Revealer id="actions_box_revealer">
#                 <Gtk.Box id="actions_box">
#                   <Gtk.MenuButton id="menu_button" />
#                 </Gtk.Box>
#               </Gtk.Revealer>
#             </Gtk.Box>
#           </Gtk.Revealer>
#         </Adw.Bin>
#         <Gtk.Separator id="sectionrow_separator" />
#         <Gtk.Revealer id="bottom_revealer">
#           <Gtk.Box id="bottom_box">
#             <Gtk.ListBox id="listbox">
#               <ItemRow />                              <!-- one per open task -->
#             </Gtk.ListBox>
#             <Gtk.Revealer id="drop_inbox_revealer">
#               <Gtk.Grid id="drop_inbox_widget" />
#             </Gtk.Revealer>
#             <Gtk.Button id="add_button">
#               <Gtk.Box id="add_button_box">
#                 <Gtk.Image />
#                 <Gtk.Label />
#               </Gtk.Box>
#             </Gtk.Button>
#             <Gtk.Revealer id="checked_revealer">
#               <Gtk.Box id="checked_listbox_container">
#                 <Gtk.ListBox id="checked_listbox">
#                   <ItemRow />                          <!-- one per completed task, paged -->
#                 </Gtk.ListBox>
#                 <Gtk.Revealer id="load_more_button_revealer">
#                   <Gtk.Button id="load_more_button" />
#                 </Gtk.Revealer>
#               </Gtk.Box>
#             </Gtk.Revealer>
#           </Gtk.Box>
#         </Gtk.Revealer>
#       </Gtk.Box>
#     </Gtk.Revealer>
#   </Gtk.ListBoxRow>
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
# src/Layouts/ItemRow.vala
#
#   <Layouts.ItemBase>
#     <Gtk.Revealer id="main_revealer">
#       <Gtk.Box id="main_box">
#         <Gtk.Revealer id="motion_top_revealer">
#           <Gtk.Grid id="motion_top_grid" />
#         </Gtk.Revealer>
#         <Gtk.Box id="h_box">
#           <Gtk.Revealer id="hide_subtask_revealer">
#             <Gtk.Button id="hide_subtask_button">
#               <Gtk.Image />
#             </Gtk.Button>
#           </Gtk.Revealer>
#           <Gtk.Box id="box">
#             <Adw.Bin id="itemrow_box">
#               <Gtk.Box id="_itemrow_box">
#                 <Gtk.Box id="handle_grid">
#                   <Gtk.Box id="content_main_box">
#                     <Gtk.Revealer id="checked_button_revealer">
#                       <Gtk.CheckButton id="checked_button" />
#                     </Gtk.Revealer>
#                     <Gtk.Box id="content_box">
#                       <Gtk.Revealer id="content_label_revealer">
#                         <Gtk.Box id="content_label_box">
#                           <Gtk.Revealer id="due_box_revealer">
#                             <Gtk.Box id="due_box">
#                               <Gtk.Label id="due_label" />
#                               <Gtk.Revealer id="repeat_revealer">
#                                 <Gtk.Image />
#                               </Gtk.Revealer>
#                             </Gtk.Box>
#                           </Gtk.Revealer>
#                           <Gtk.Label id="content_label" />
#                           <Gtk.Revealer id="description_image_revealer">
#                             <Gtk.Image />
#                           </Gtk.Revealer>
#                           <Gtk.Revealer id="reminder_revealer">
#                             <Gtk.Box id="reminder_box">
#                               <Gtk.Image />
#                               <Gtk.Label id="reminder_count" />
#                             </Gtk.Box>
#                           </Gtk.Revealer>
#                           <LabelsSummary id="labels_summary" />
#                           <Gtk.Box id="right_box">
#                             <Gtk.Revealer id="deadline_revealer">
#                               <Gtk.Box id="deadline_box">
#                                 <Gtk.Image />
#                                 <Gtk.Label id="deadline_label" />
#                               </Gtk.Box>
#                             </Gtk.Revealer>
#                             <Gtk.Revealer id="project_name_label_revealer">
#                               <Gtk.Label id="project_name_label" />
#                             </Gtk.Revealer>
#                           </Gtk.Box>
#                         </Gtk.Box>
#                       </Gtk.Revealer>
#                       <Gtk.Revealer id="content_entry_revealer">
#                         <TextView id="content_textview" />
#                       </Gtk.Revealer>
#                     </Gtk.Box>
#                     <Gtk.Revealer id="hide_loading_revealer">
#                       <Gtk.Box id="top_right_box">
#                         <PinButton id="pin_button" />
#                         <LoadingButton id="hide_loading_button" />
#                       </Gtk.Box>
#                     </Gtk.Revealer>
#                   </Gtk.Box>
#                   <Gtk.Revealer id="detail_revealer">
#                     <!-- the body below is built the first time the row is expanded -->
#                     <Gtk.Box id="details_grid">
#                       <Gtk.Revealer id="markdown_revealer">
#                         <MarkdownEditor id="markdown_editor" />
#                       </Gtk.Revealer>
#                       <ItemLabels id="item_labels" />
#                       <Gtk.Box id="action_box">
#                         <Gtk.Box id="dates_box">
#                           <ScheduleButton id="schedule_button" />
#                           <DeadlineButton id="deadline_button_detail" />
#                         </Gtk.Box>
#                         <Gtk.Box id="action_box_right">
#                           <Gtk.Overlay id="attachments_button_overlay">
#                             <Gtk.MenuButton id="attachments_button">
#                               <Gtk.Popover slot="popover">
#                                 <Attachments id="attachments" />
#                               </Gtk.Popover>
#                             </Gtk.MenuButton>
#                             <Gtk.Label id="attachments_count" slot="overlay" />
#                           </Gtk.Overlay>
#                           <LabelPicker.LabelButton id="label_button" />
#                           <PriorityButton id="priority_button" />
#                           <ReminderPicker.ReminderButton id="reminder_button" />
#                           <DeadlineButton id="deadline_button" />
#                           <Gtk.MenuButton id="menu_button" />
#                         </Gtk.Box>
#                       </Gtk.Box>
#                     </Gtk.Box>
#                   </Gtk.Revealer>
#                 </Gtk.Box>
#                 <Gtk.Revealer id="select_revealer">
#                   <Gtk.CheckButton id="select_checkbutton" />
#                 </Gtk.Revealer>
#               </Gtk.Box>
#             </Adw.Bin>
#             <Gtk.Revealer id="add_subtasks_button_revealer">
#               <Gtk.Button id="add_subtasks_button">
#                 <Gtk.Box id="add_subtasks_box">
#                   <Gtk.Image />
#                   <Gtk.Label />
#                 </Gtk.Box>
#               </Gtk.Button>
#             </Gtk.Revealer>
#             <Gtk.Revealer id="show_subtasks_revealer">
#               <Gtk.Button id="show_subtasks_button">
#                 <Gtk.Box id="show_subtasks_box">
#                   <Gtk.Image />
#                   <Gtk.Label id="show_subtasks_label" />
#                 </Gtk.Box>
#               </Gtk.Button>
#             </Gtk.Revealer>
#             <SubItems id="subitems" />
#           </Gtk.Box>
#         </Gtk.Box>
#       </Gtk.Box>
#     </Gtk.Revealer>
#   </Layouts.ItemBase>
#
#   <!-- menu_button's popover, in the expanded row's action bar -->
#   <Gtk.Popover>
#     <Gtk.Box>
#       <ContextMenu.MenuSwitch id="use_note_item" />
#       <ContextMenu.MenuSeparator />
#       <ContextMenu.MenuItem id="copy_clipboard_item" />
#       <ContextMenu.MenuItem id="duplicate_item" />
#       <ContextMenu.MenuItem id="export_ics_item" />
#       <ContextMenu.MenuItem id="move_item" />              <!-- opens <ProjectPicker> -->
#       <ContextMenu.MenuItem id="delete_item" />
#       <ContextMenu.MenuSeparator />
#       <ContextMenu.MenuItem id="more_information_item" />  <!-- opens the change-history dialog -->
#     </Gtk.Box>
#   </Gtk.Popover>
#
#   <!-- right-click on the row -->
#   <Gtk.Popover id="menu_handle_popover">
#     <Gtk.Box>
#       <ContextMenu.MenuItem id="complete_item" />
#       <ContextMenu.MenuItem id="edit_item" />
#       <ContextMenu.MenuSeparator />
#       <ContextMenu.MenuItem id="today_item" />
#       <ContextMenu.MenuItem id="tomorrow_item" />
#       <ContextMenu.MenuItem id="pick_date_item" />         <!-- opens <DatePicker> -->
#       <ContextMenu.MenuItem id="no_date_item" />
#       <ContextMenu.MenuSeparator />
#       <ContextMenu.MenuItem id="pinboard_item" />
#       <ContextMenu.MenuItem id="move_item" />              <!-- opens <ProjectPicker> -->
#       <ContextMenu.MenuItem id="labels_item" />            <!-- opens <LabelPicker> -->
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
# block   data-grid-grouping-1
# reui    @reui/data-grid  @reui/sortable  @reui/badge
# shadcn  collapsible  checkbox  dropdown-menu  context-menu  textarea  pagination  empty
# note    SectionRow is the grouping-1 collapsible group row, ItemRow the data-grid row;
#         detail_revealer expands in place (textarea + the picker buttons), it is not the sheet.
#         Drag commits once on drop through @reui/sortable's onValueChange-after-drop handler:
#         POST /items/order for a move inside a section, PATCH /items/[itemId] for a cross-section
#         drop (section_id), POST /projects/[projectId]/sections/order for section drag; collapse is
#         PATCH /sections/[sectionId], checked_button PATCH /items/[itemId], load_more a ?page bump.
