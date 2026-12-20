# frozen_string_literal: true

# /_apps/tasks/pinboard — Pinboard
#
# Planify: core/Objects/Filters/Pinboard.vala, src/Views/Filter.vala, src/Widgets/PinnedItemsBox.vala
#
# Every task flagged pinned, wherever it lives: Objects.Filters.Pinboard contributes no widgets, only the title, icon,
# colour and count, and it is what tells the generic src/Views/Filter.vala to load Store's get_items_pinned and to keep
# a row only while item.pinned holds.
# ── Planify's widget tree ──────────────────────────────────────────────────
#
# src/Views/Filter.vala
#
# One view reused by every flat filter. The project-filter chip and the filter chip
# flow box are only built for All Tasks, and the view-setting revealer only opens its
# "Delete All Completed Tasks" menu for the other filters, Pinboard among them.
#
#   <Adw.Bin>
#     <Adw.ToolbarView>
#       <HeaderBar slot="top-bar">
#         <Gtk.Revealer id="view_setting_revealer" slot="end">
#           <Gtk.Overlay>
#             <Gtk.MenuButton>
#               <Gtk.Popover slot="popover">
#                 <Gtk.Box>
#                   <ContextMenu.MenuItem />
#                 </Gtk.Box>
#               </Gtk.Popover>
#             </Gtk.MenuButton>
#             <Gtk.Revealer id="indicator_revealer">
#               <Gtk.Grid />
#             </Gtk.Revealer>
#           </Gtk.Overlay>
#         </Gtk.Revealer>
#       </HeaderBar>
#       <Gtk.Overlay slot="content">
#         <Gtk.ScrolledWindow>
#           <Adw.Clamp>
#             <Gtk.Box>
#               <Gtk.Box>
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
#                 <Gtk.Box slot="listbox">
#                   <Gtk.ListBox id="listbox">
#                     <ItemRow />
#                   </Gtk.ListBox>
#                   <Gtk.Revealer id="load_more_button_revealer">
#                     <Gtk.Button id="load_more_button" />
#                   </Gtk.Revealer>
#                 </Gtk.Box>
#                 <Adw.StatusPage slot="placeholder" />
#               </Gtk.Stack>
#             </Gtk.Box>
#           </Adw.Clamp>
#         </Gtk.ScrolledWindow>
#         <MagicButton slot="overlay" />
#       </Gtk.Overlay>
#     </Adw.ToolbarView>
#   </Adw.Bin>
#
# src/Widgets/PinnedItemsBox.vala
#
# Planify's other rendering of a pin set: a wrap box of card-shaped ItemBoards for one
# project's pinned items, built by the project list and board views rather than by this
# filter view, which shows the same items as plain ItemRows.
#
#   <Adw.Bin>
#     <Gtk.Revealer id="main_revealer">
#       <Adw.WrapBox id="box_layout">
#         <ItemBoard />
#       </Adw.WrapBox>
#     </Gtk.Revealer>
#   </Adw.Bin>
#
#
# ── ReUI ──────────────────────────────────────────────────────────────────
#
# block   data-grid-filtering-1  empty-state-11
# reui    @reui/data-grid  @reui/filters  @reui/frame
# shadcn  checkbox  badge  empty  popover  dropdown-menu  pagination
# note    Store.get_items_pinned; a row leaves the grid the moment item.pinned clears, so the pin
#         toggle patches items/[itemId] and the list refetches. PinnedItemsBox's ItemBoard card grid
#         belongs to the project views, not here — this route is plain rows.

get "/" do
  client = VIKUNJA.authenticated(VIKUNJA_TOKEN.empty? ? opencloud_access_token : VIKUNJA_TOKEN)

  # One page is enough for a list view, and the instance caps per_page at its max_items_per_page regardless.
  tasks = client.tasks(filter: "done = false", sort_by: ["due_date"]).take(50)

  render("pinboard", tasks: tasks.select{|task| task.is_favorite == true}.map(&:value))
end

__END__

import { TaskView, type Task } from "@/components/tasks/task-view"

export default function Pinboard({ tasks }: { tasks: Task[] }) {
  return <TaskView title="Pinboard" tasks={tasks} />
}
