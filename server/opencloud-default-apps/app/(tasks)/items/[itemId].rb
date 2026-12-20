# frozen_string_literal: true

# /_apps/tasks/items/[itemId] — Task
#
# Planify: src/Layouts/ItemSidebarView.vala, src/Widgets/SubItems.vala, src/Widgets/ItemDetailCompleted.vala,
# src/Widgets/LabelsSummary.vala
#
# One task, open for editing: the item id picks the task, and whether it is completed decides between the editable
# sidebar form and the read-only completed page.
# ── Planify's widget tree ──────────────────────────────────────────────────
#
# src/Layouts/ItemSidebarView.vala
#
#   <Adw.Bin id="ItemSidebarView">
#     <Adw.ToolbarView>
#       <Adw.HeaderBar slot="top-bar">
#         <Gtk.Button id="parent_back_button" slot="start">
#           <Gtk.Box>
#             <Gtk.Image />
#             <Gtk.Label id="parent_label" />
#           </Gtk.Box>
#         </Gtk.Button>
#         <Gtk.Label slot="title" />
#         <Gtk.Revealer id="spinner_revealer" slot="end">
#           <Adw.Spinner />
#         </Gtk.Revealer>
#         <PinButton id="pin_button" slot="end" />
#         <Gtk.MenuButton id="menu_button" slot="end">
#           <Gtk.Popover slot="popover">
#             <Gtk.Box>
#               <MenuSwitch id="use_note_item" />
#               <MenuSeparator />
#               <MenuItem id="copy_clipboard_item" />
#               <MenuItem id="duplicate_item" />
#               <MenuItem id="move_item" />
#               <MenuItem id="export_ics_item" />
#               <MenuItem id="delete_item" />
#               <MenuSeparator />
#               <MenuItem id="more_information_item" />
#             </Gtk.Box>
#           </Gtk.Popover>
#         </Gtk.MenuButton>
#         <Gtk.Button id="close_button" slot="end" />
#       </Adw.HeaderBar>
#       <ScrolledWindow slot="content">
#         <Gtk.Box>
#           <Adw.PreferencesGroup id="content_group">
#             <TextView id="content_textview" />
#           </Adw.PreferencesGroup>
#           <Adw.PreferencesGroup id="properties_group">
#             <Gtk.Grid id="properties_grid">
#               <StatusButton id="status_button" />
#               <SectionButton id="section_button" />
#               <ScheduleButton id="schedule_button" />
#               <PriorityButton id="priority_button" />
#               <LabelButton id="label_button" />
#               <ReminderButton id="reminder_button" />
#               <DeadlineButton id="deadline_button" />
#             </Gtk.Grid>
#           </Adw.PreferencesGroup>
#           <Gtk.Box id="description_group">
#             <Gtk.Box id="description_header">
#               <Gtk.Label />
#               <Gtk.Button id="expand_button" />
#             </Gtk.Box>
#             <Gtk.Revealer id="markdown_editor_revealer">
#               <Adw.Bin>
#                 <MarkdownEditor id="markdown_editor" />
#               </Adw.Bin>
#             </Gtk.Revealer>
#           </Gtk.Box>
#           <SubItems id="subitems" />
#           <Attachments id="attachments" />
#         </Gtk.Box>
#       </ScrolledWindow>
#     </Adw.ToolbarView>
#   </Adw.Bin>
#
#   The expand_button opens the description on its own, as a second dialog
#   (open_description_dialog):
#
#   <Adw.Dialog>
#     <Adw.ToolbarView>
#       <Adw.HeaderBar slot="top-bar" />
#       <Gtk.ScrolledWindow slot="content">
#         <MarkdownEditor />
#       </Gtk.ScrolledWindow>
#     </Adw.ToolbarView>
#   </Adw.Dialog>
#
#   How a task is reached (src/MainWindow.vala, EventBus.open_item): the detail
#   pane is the sidebar of an Adw.OverlaySplitView whose content is the views
#   stack, so every view opens a task by showing this one sidebar beside itself,
#   and close_item hides it again:
#
#   <Adw.OverlaySplitView id="views_split_view">
#     <Adw.ViewStack id="views_stack" slot="content" />
#     <ItemSidebarView id="item_sidebar_view" slot="sidebar" />
#   </Adw.OverlaySplitView>
#
# src/Widgets/SubItems.vala
#
#   <Adw.Bin id="SubItems">
#     <Gtk.Revealer id="main_revealer">
#       <Gtk.Box id="main_grid">
#         <Gtk.Revealer id="sub_tasks_header_revealer">
#           <Gtk.Box id="sub_tasks_header">
#             <Gtk.Label />
#             <LoadingButton id="add_button" />
#           </Gtk.Box>
#         </Gtk.Revealer>
#         <Gtk.ListBox id="listbox">
#           <ItemRow />
#           <Adw.Bin slot="placeholder">
#             <Gtk.Label />
#           </Adw.Bin>
#         </Gtk.ListBox>
#         <Gtk.Revealer id="checked_revealer">
#           <Gtk.Box id="checked_listbox_container">
#             <Gtk.ListBox id="checked_listbox">
#               <ItemRow />
#             </Gtk.ListBox>
#             <Gtk.Revealer id="load_more_button_revealer">
#               <Gtk.Button id="load_more_button" />
#             </Gtk.Revealer>
#           </Gtk.Box>
#         </Gtk.Revealer>
#       </Gtk.Box>
#     </Gtk.Revealer>
#   </Adw.Bin>
#
#   In board mode the two listboxes hold <ItemBoard> rather than <ItemRow>.
#   add_button opens <QuickAdd> with this task as the parent.
#
# src/Widgets/ItemDetailCompleted.vala
#
#   <Adw.NavigationPage id="ItemDetailCompleted">
#     <Adw.ToolbarView>
#       <Adw.HeaderBar slot="top-bar" />
#       <ScrolledWindow slot="content">
#         <Gtk.Box>
#           <Adw.PreferencesGroup id="content_group">
#             <TextView id="content_textview" />
#           </Adw.PreferencesGroup>
#           <Adw.PreferencesGroup id="properties_group">
#             <Gtk.Grid id="properties_grid">
#               <Adw.Bin>
#                 <Gtk.Grid id="card_grid">
#                   <Gtk.Image />
#                   <Gtk.Label />
#                   <Gtk.Label />
#                 </Gtk.Grid>
#               </Adw.Bin>
#             </Gtk.Grid>
#           </Adw.PreferencesGroup>
#           <Adw.PreferencesGroup id="description_group">
#             <Adw.Bin>
#               <MarkdownEditor id="markdown_editor" />
#             </Adw.Bin>
#           </Adw.PreferencesGroup>
#           <Adw.PreferencesGroup id="subitems_group">
#             <Gtk.ListBox id="listbox">
#               <CompletedTaskRow />
#             </Gtk.ListBox>
#           </Adw.PreferencesGroup>
#         </Gtk.Box>
#       </ScrolledWindow>
#     </Adw.ToolbarView>
#   </Adw.NavigationPage>
#
#   The three property cards are Completed At, Section and Priority; the
#   sub-tasks group is only appended when the task has children.
#
# src/Widgets/LabelsSummary.vala
#
#   <Adw.Bin id="LabelsSummary">
#     <Gtk.Revealer id="revealer">
#       <Gtk.Box id="content_box">
#         <Gtk.Box id="box_layout">
#           <ItemLabelChild />
#         </Gtk.Box>
#         <Gtk.Revealer id="more_label_revealer">
#           <Adw.Bin id="more_label_grid">
#             <Gtk.Label id="more_label" />
#           </Adw.Bin>
#         </Gtk.Revealer>
#       </Gtk.Box>
#     </Gtk.Revealer>
#   </Adw.Bin>
#
#   max_items labels get a chip each; the rest collapse into the "+N" chip.
#
#
# ── ReUI ──────────────────────────────────────────────────────────────────
#
# block   sheet-9  data-grid-grouping-1
# reui    @reui/date-selector  @reui/time-picker  @reui/number-field  @reui/data-grid  @reui/frame
# shadcn  sheet  textarea  select  combobox  calendar  switch  input-group  dropdown-menu  popover
#         badge  checkbox  collapsible  attachment  item  field  button-group  breadcrumb
#         pagination  spinner  sonner  dialog
# note    sheet-9's in-place field rows, one per properties_grid button: status and priority
#         dropdown-menu + badge, section combobox, labels multi-combobox with badge chips (+N for
#         LabelsSummary's overflow), schedule date-selector + time-picker + calendar, deadline
#         date-selector, reminder the same plus number-field for the RELATIVE mm_offset, pin
#         switch. Title and description are textarea (description's expand_button is a second
#         dialog holding the same textarea, collapsible when inline); header menu is
#         dropdown-menu with a switch item for use_note. SubItems are ItemRow data-grid rows +
#         checkbox, the checked listbox a collapsible group with pagination for load_more;
#         Attachments inline as attachment + item. Completed tasks swap properties_grid for
#         @reui/frame + item cards + badge.

# Updating is a POST in Vikunja and creating is a PUT, which is its convention
# and the reverse of most APIs; the gem spells the partial update `patch`.
#
# Only the fields a row can toggle: the checkbox and the pin. The rest of the
# detail pane is not built yet.
patch "/" do
  payload = {}

  unless params["done"].nil?
    payload[:done] = params["done"].to_s == "true"
  end

  unless params["favorite"].nil?
    payload[:is_favorite] = params["favorite"].to_s == "true"
  end

  unless payload.empty?
    client = VIKUNJA.authenticated(VIKUNJA_TOKEN.empty? ? opencloud_access_token : VIKUNJA_TOKEN)

    client.task(params["itemId"]).patch(payload)
  end

  status(303)
  headers("location" => request.referer || "#{BASE_PATH}/inbox")
  ""
end
