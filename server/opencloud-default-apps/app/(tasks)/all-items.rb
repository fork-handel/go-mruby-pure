# frozen_string_literal: true

# /_apps/tasks/all-items — All Tasks
#
# Planify: core/Objects/Filters/AllItems.vala, src/Views/Filter.vala
#
# Every uncompleted top-level task: Objects.Filters.AllItems drives Store.get_items_no_parent (false) (AllItems.includes
# — not checked, no parent), and it is the only filter with sorting, so it alone gets the ItemSortFilter popover behind
# the view-settings button, the indicator dot when the sort or filters are not the default, the FilterFlowBox of
# removable filter chips above the list, and drag-reorder on its rows.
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
#                 <ItemSortFilter />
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
#               <FilterFlowBox id="filters_flowbox" />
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
# block   data-grid-filtering-2  empty-state-11
# reui    @reui/data-grid  @reui/filters  @reui/frame  @reui/sortable
# shadcn  checkbox  badge  empty  collapsible  popover  toggle-group  pagination
# note    Store.get_items_no_parent(false). The only sorting_supported filter: @reui/filters is
#         ItemSortFilter (toggle-group for sort order), FilterFlowBox is its removable chips, the
#         indicator dot is a badge on the trigger, and rows drag-reorder via @reui/sortable.
#         No Delete All Completed item here.

get "/" do
  client = VIKUNJA.authenticated(VIKUNJA_TOKEN.empty? ? opencloud_access_token : VIKUNJA_TOKEN)

  # One page is enough for a list view, and the instance caps per_page at its max_items_per_page regardless.
  tasks = client.tasks(filter: "done = false", sort_by: ["due_date"]).take(50)

  render("all-items", tasks: tasks.map(&:value))
end

__END__

import { TaskView, type Task } from "@/components/tasks/task-view"

export default function AllTasks({ tasks }: { tasks: Task[] }) {
  return <TaskView title="All tasks" tasks={tasks} />
}
