# frozen_string_literal: true

# /_apps/tasks/repeating — Repeating
#
# Planify: core/Objects/Filters/Repeating.vala, src/Views/Filter.vala
#
# Tasks whose due date recurs: Objects.Filters.Repeating drives Store.get_items_repeating (false), rows are grouped by
# project, and the view-settings button and project chip both stay hidden.
# ── Planify's widget tree ──────────────────────────────────
#
# src/Views/Filter.vala
#
#   <Adw.Bin>
#     <Adw.ToolbarView slot="child">
#       <HeaderBar slot="top-bar">
#         <Gtk.Revealer id="view_setting_revealer">
#           <Gtk.Overlay>
#             <Gtk.MenuButton id="view_setting_button">
#               <Gtk.Popover slot="popover">
#                 <Gtk.Box>
#                   <ContextMenu.MenuItem id="delete_all_completed" />
#                 </Gtk.Box>
#               </Gtk.Popover>
#             </Gtk.MenuButton>
#             <Gtk.Revealer id="indicator_revealer" slot="overlay">
#               <Gtk.Grid />
#             </Gtk.Revealer>
#           </Gtk.Overlay>
#         </Gtk.Revealer>
#       </HeaderBar>
#       <Gtk.Overlay slot="content">
#         <Gtk.ScrolledWindow>
#           <Adw.Clamp slot="child">
#             <Gtk.Box>
#               <Gtk.Box id="title_box">
#                 <Gtk.Image id="title_icon" />
#                 <Gtk.Label id="title_label" />
#               </Gtk.Box>
#               <Gtk.Revealer id="project_filter_revealer">
#                 <Gtk.MenuButton id="project_filter_button">
#                   <Gtk.Popover slot="popover">
#                     <ProjectPickerCore />
#                   </Gtk.Popover>
#                 </Gtk.MenuButton>
#               </Gtk.Revealer>
#               <Gtk.Stack id="listbox_stack">
#                 <Gtk.Box id="listbox_box">
#                   <Gtk.ListBox id="listbox">
#                     <ItemSortFilter.header_box slot="header" />
#                     <ItemRow />
#                   </Gtk.ListBox>
#                   <Gtk.Revealer id="load_more_button_revealer">
#                     <Gtk.Button id="load_more_button" />
#                   </Gtk.Revealer>
#                 </Gtk.Box>
#                 <Adw.StatusPage id="listbox_placeholder" />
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
# ── ReUI ──────────────────────────────────────────────────────────────────
#
# block   data-grid-filtering-1  empty-state-11
# reui    @reui/data-grid  @reui/filters  @reui/frame
# shadcn  checkbox  badge  empty  collapsible  popover  dropdown-menu  pagination
# note    Store.get_items_repeating(false), grouped by project; the recurrence rule rides the row as a
#         badge. Project chip hidden, view-settings dropdown-menu holds only Delete All Completed.

get "/" do
  client = VIKUNJA.authenticated(VIKUNJA_TOKEN.empty? ? opencloud_access_token : VIKUNJA_TOKEN)

  # One page is enough for a list view, and the instance caps per_page at its max_items_per_page regardless.
  tasks = client.tasks(filter: "done = false", sort_by: ["due_date"]).take(50)

  render("repeating", tasks: tasks.select{|task| task.repeat_after.to_i.positive?}.map(&:value))
end

__END__

import { TaskView, type Task } from "@/components/tasks/task-view"

export default function Repeating({ tasks }: { tasks: Task[] }) {
  return <TaskView title="Repeating" tasks={tasks} />
}
