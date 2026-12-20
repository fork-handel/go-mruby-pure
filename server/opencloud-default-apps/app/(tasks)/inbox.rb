# frozen_string_literal: true

# /_apps/tasks/inbox — Inbox
#
# Planify: core/Objects/Filters/Inbox.vala, src/Views/Project/Project.vala
#
# The landing list of tasks that have not been filed anywhere else; the inbox is a real project (the project whose id is
# the local-inbox-project-id setting), so add_inbox_view in src/MainWindow.vala hands it to add_project_view and
# Views.Project builds the view, which means this route gets the full project chrome (List/Board toggle, sections,
# project actions menu, multi-select toolbar) rather than Views.Filter, and Objects.Filters.Inbox only supplies the
# sidebar row's name, icon and colour.
# ── Planify's widget tree ──────────────────────────────────
#
# src/Views/Project/Project.vala
#
#   <Adw.Bin>
#     <Adw.ToolbarView slot="child">
#       <HeaderBar slot="top-bar">
#         <Gtk.MenuButton id="menu_button">
#           <Gtk.Popover slot="popover">
#             <Gtk.Box>
#               <ContextMenu.MenuItem id="edit_item" />
#               <ContextMenu.MenuItem id="schedule_item" />
#               <ContextMenu.MenuItem id="duplicate_item" />
#               <ContextMenu.MenuSeparator />
#               <ContextMenu.MenuItem id="add_section_item" />
#               <ContextMenu.MenuItem id="manage_sections" />
#               <ContextMenu.MenuItem id="calendar_sync_item" />
#               <ContextMenu.MenuSeparator />
#               <ContextMenu.MenuItem id="select_item" />
#               <ContextMenu.MenuItem id="paste_item" />
#               <ContextMenu.MenuItem id="expand_all_item" />
#               <ContextMenu.MenuSeparator />
#               <ContextMenu.MenuItem id="archive_item" />
#               <ContextMenu.MenuItem id="delete_item" />
#             </Gtk.Box>
#           </Gtk.Popover>
#         </Gtk.MenuButton>
#         <Gtk.Overlay id="view_setting_overlay">
#           <Gtk.MenuButton id="view_setting_button">
#             <Gtk.Popover slot="popover">
#               <Gtk.Box>
#                 <Adw.ToggleGroup>
#                   <Adw.Toggle id="list_toggle" />
#                   <Adw.Toggle id="board_toggle" />
#                 </Adw.ToggleGroup>
#                 <Gtk.Label />
#                 <ContextMenu.MenuPicker id="sorted_by_item" />
#                 <ContextMenu.MenuSwitch id="sort_order_item" />
#                 <ContextMenu.MenuSeparator />
#                 <Gtk.Label />
#                 <ContextMenu.MenuPicker id="due_date_item" />
#                 <ContextMenu.MenuCheckPicker id="priority_filter" />
#                 <ContextMenu.MenuItem id="labels_filter" />
#                 <ContextMenu.MenuSeparator />
#                 <Gtk.Box id="show_completed_box">
#                   <ContextMenu.MenuSwitch id="show_completed_item" />
#                   <Gtk.Button id="show_completed_item_button" />
#                 </Gtk.Box>
#               </Gtk.Box>
#             </Gtk.Popover>
#           </Gtk.MenuButton>
#           <Gtk.Revealer id="indicator_revealer" slot="overlay">
#             <Gtk.Grid />
#           </Gtk.Revealer>
#         </Gtk.Overlay>
#         <Gtk.Revealer id="calendar_sync_revealer">
#           <Gtk.Overlay>
#             <Gtk.Button id="calendar_sync_button" />
#             <Adw.Bin id="calendar_sync_indicator" slot="overlay" />
#           </Gtk.Overlay>
#         </Gtk.Revealer>
#       </HeaderBar>
#       <MultiSelectToolbar id="multiselect_toolbar" slot="bottom-bar" />
#       <Gtk.Overlay slot="content">
#         <Adw.ViewStack id="project_stack">
#           <Gtk.Revealer id="project_view_revealer">
#             <List />
#             <Board />
#           </Gtk.Revealer>
#           <Adw.Spinner id="loading_spinner" />
#         </Adw.ViewStack>
#         <MagicButton slot="overlay" />
#       </Gtk.Overlay>
#     </Adw.ToolbarView>
#   </Adw.Bin>
#
#
# ── ReUI ──────────────────────────────────────────────────────────────────
#
# block   app-shell-14  data-grid-grouping-1
# reui    @reui/data-grid  @reui/kanban  @reui/sortable  @reui/filters
# shadcn  tabs  toggle-group  dropdown-menu  button-group  badge  checkbox  empty  collapsible
#         switch  select  popover  spinner
# note    Views.Project, not Views.Filter: full project chrome for the local-inbox-project-id project —
#         List/Board toggle-group, the actions dropdown-menu, MultiSelectToolbar as button-group plus a
#         count badge, sections as collapsible group rows, loading_spinner as spinner.

get "/" do
  client = VIKUNJA.authenticated(VIKUNJA_TOKEN.empty? ? opencloud_access_token : VIKUNJA_TOKEN)

  # Vikunja's Inbox is a real project, which is why Planify's inbox is a project
  # view rather than a filter view. The rows are read through the project's list
  # VIEW rather than the project directly: a view owns the order, so fetching any
  # other way returns rows the drag cannot meaningfully rewrite.
  inbox = client.projects(q: "inbox").first
  view = nil
  tasks = []

  unless inbox.nil?
    # The project payload already carries its views, so this needs no second request.
    view = inbox.views.find{|each| each.view_kind == "list"}

    unless view.nil?
      tasks = client.project(inbox.id).view(view.id).tasks(filter: "done = false", sort_by: ["position"]).take(50)
    end
  end

  render("inbox", tasks: tasks.map(&:value), viewId: view&.id)
end

__END__

import { TaskView, type Task } from "@/components/tasks/task-view"

export default function Inbox({ tasks, viewId }: { tasks: Task[]; viewId: number | null }) {
  return (
    <TaskView
      title="Inbox"
      tasks={tasks}
      viewId={viewId}
    />
  )
}
