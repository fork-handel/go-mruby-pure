# frozen_string_literal: true

# /_apps/tasks/completed — Completed
#
# Planify: core/Objects/Filters/Completed.vala, src/Views/Filter.vala
#
# Every checked task, grouped under relative completion-date headers and ordered newest-completion first:
# Objects.Filters.Completed drives Store.get_items_completed (), and it is the only filter that shows checked items — so
# it hides the MagicButton, reveals the multi-select project chip above the list, and its view-settings menu holds the
# single destructive Delete All Completed Tasks item.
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
# block   data-grid-filtering-1
# reui    @reui/data-grid  @reui/filters  @reui/frame
# shadcn  checkbox  badge  empty  collapsible  popover  combobox  dropdown-menu  pagination
# note    Store.get_items_completed; the only filter showing checked rows, so group rows are
#         relative completion dates and the project chip is the revealed combobox-in-popover.
#         No MagicButton. view-settings dropdown-menu holds only Delete All Completed -> completed/delete.

get "/" do
  client = VIKUNJA.authenticated(VIKUNJA_TOKEN.empty? ? opencloud_access_token : VIKUNJA_TOKEN)

  tasks = client.tasks(filter: "done = true", sort_by: ["done_at"], order_by: ["desc"]).take(50)

  render("completed", tasks: tasks.map(&:value))
end

__END__

import { TaskView, type Task } from "@/components/tasks/task-view"

export default function Completed({ tasks }: { tasks: Task[] }) {
  return <TaskView title="Completed" tasks={tasks} />
}
