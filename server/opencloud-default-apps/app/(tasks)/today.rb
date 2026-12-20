# frozen_string_literal: true

# /_apps/tasks/today — Today
#
# Planify: src/Views/Today.vala, core/Objects/Filters/Today.vala, src/Widgets/EventsList.vala, src/Widgets/EventRow.vala
#
# The day's work: the tasks due today, the overdue backlog stacked above them, and the day's calendar events —
# Objects.Filters.Today contributes no widgets, only the title, icon, counts and the filter bag (priority, labels,
# assignment) that the view-option popover edits, and membership is decided by the current local date against Store's
# valid_item_by_date / valid_item_by_overdue.
# ── Planify's widget tree ──────────────────────────────────────────────────
#
# src/Views/Today.vala
#
#   <Adw.Bin>
#     <Adw.ToolbarView>
#       <HeaderBar slot="top-bar">
#         <Gtk.Overlay slot="end">
#           <Gtk.MenuButton>
#             <Gtk.Popover slot="popover">
#               <Gtk.Box>
#                 <ContextMenu.MenuPicker />
#                 <ContextMenu.MenuSeparator />
#                 <Gtk.Label />
#                 <ContextMenu.MenuCheckPicker id="priority_filter" />
#                 <ContextMenu.MenuItem />
#                 <ContextMenu.MenuCheckPicker id="assignment_filter" />
#                 <ContextMenu.MenuSeparator />
#                 <ContextMenu.MenuSwitch id="show_completed_item" />
#               </Gtk.Box>
#             </Gtk.Popover>
#           </Gtk.MenuButton>
#           <Gtk.Revealer id="indicator_revealer">
#             <Gtk.Grid />
#           </Gtk.Revealer>
#         </Gtk.Overlay>
#       </HeaderBar>
#       <Gtk.Overlay slot="content">
#         <Gtk.ScrolledWindow id="scrolled_window">
#           <Adw.Clamp>
#             <Gtk.Box>
#               <Gtk.Box>
#                 <Gtk.Image />
#                 <Gtk.Label id="title_label" />
#                 <Gtk.Label id="date_label" />
#               </Gtk.Box>
#               <Gtk.Revealer id="event_list_revealer">
#                 <EventsList id="event_list" />
#               </Gtk.Revealer>
#               <FilterFlowBox />
#               <Gtk.Stack id="listbox_placeholder_stack">
#                 <Gtk.Box slot="listbox">
#                   <Gtk.Revealer id="overdue_revealer">
#                     <Gtk.Box>
#                       <Gtk.Box>
#                         <Gtk.Box>
#                           <Gtk.Label />
#                           <ScheduleButton />
#                         </Gtk.Box>
#                         <Gtk.Separator />
#                       </Gtk.Box>
#                       <Gtk.Grid>
#                         <Gtk.ListBox id="overdue_listbox">
#                           <ItemRow />
#                         </Gtk.ListBox>
#                       </Gtk.Grid>
#                     </Gtk.Box>
#                   </Gtk.Revealer>
#                   <Gtk.Revealer id="today_revealer">
#                     <Gtk.Box>
#                       <Gtk.Label />
#                       <Gtk.Separator />
#                     </Gtk.Box>
#                   </Gtk.Revealer>
#                   <Gtk.Grid id="listbox_grid">
#                     <Gtk.ListBox id="listbox">
#                       <ItemRow />
#                     </Gtk.ListBox>
#                   </Gtk.Grid>
#                   <Gtk.Revealer id="completed_revealer">
#                     <Gtk.Box>
#                       <Gtk.Box>
#                         <Gtk.Label />
#                       </Gtk.Box>
#                       <Gtk.Separator />
#                       <Gtk.Grid>
#                         <Gtk.ListBox id="completed_listbox">
#                           <ItemRow />
#                         </Gtk.ListBox>
#                       </Gtk.Grid>
#                     </Gtk.Box>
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
# src/Widgets/EventsList.vala
#
#   <Adw.Bin>
#     <Gtk.Revealer id="main_revealer">
#       <Gtk.Grid>
#         <Gtk.Grid>
#           <Gtk.ListBox id="listbox">
#             <EventRow />
#           </Gtk.ListBox>
#         </Gtk.Grid>
#       </Gtk.Grid>
#     </Gtk.Revealer>
#   </Adw.Bin>
#
# src/Widgets/EventRow.vala
#
#   <Gtk.ListBoxRow>
#     <Gtk.Box>
#       <Gtk.Label id="time_label" />
#       <Gtk.Grid id="color_grid" />
#       <Gtk.Label id="name_label" />
#       <Gtk.Image />
#     </Gtk.Box>
#     <Gtk.Popover id="popover">
#       <Gtk.ScrolledWindow>
#         <Gtk.Box>
#           <Gtk.Box>
#             <Gtk.Label />
#             <Gtk.Label />
#             <Gtk.Label />
#           </Gtk.Box>
#           <Gtk.Separator />
#           <Gtk.Grid>
#             <Gtk.Image />
#             <Gtk.Label />
#             <Gtk.Label />
#           </Gtk.Grid>
#           <Gtk.Grid>
#             <Gtk.Label />
#             <Gtk.Text />
#             <Gtk.Button />
#           </Gtk.Grid>
#         </Gtk.Box>
#       </Gtk.ScrolledWindow>
#     </Gtk.Popover>
#   </Gtk.ListBoxRow>
#
#
# ── ReUI ──────────────────────────────────────────────────────────────────
#
# block   data-grid-grouping-1
# reui    @reui/data-grid  @reui/filters  @reui/frame
# shadcn  checkbox  badge  empty  collapsible  separator  popover  toggle-group  switch
# note    Three stacked sections in one grid — overdue (its header carries the ScheduleButton), today,
#         and the completed revealer behind the show_completed switch. The view-option popover is
#         @reui/filters (priority / labels / assignment check pickers); FilterFlowBox is its chips.
#         EventsList/EventRow drop with Evolution, so nothing renders the day's events.

get "/" do
  today = Date.today.to_s

  client = VIKUNJA.authenticated(VIKUNJA_TOKEN.empty? ? opencloud_access_token : VIKUNJA_TOKEN)

  # One page is enough for a list view, and the instance caps per_page at its max_items_per_page regardless.
  tasks = client.tasks(filter: "done = false", sort_by: ["due_date"]).take(50)

  render("today", tasks: tasks.select{|task| !task.due_date.to_s.empty? && task.due_date != "0001-01-01T00:00:00Z" && task.due_date.to_s[0, 10] <= today}.map(&:value))
end

__END__

import { TaskView, type Task } from "@/components/tasks/task-view"

export default function Today({ tasks }: { tasks: Task[] }) {
  return <TaskView title="Today" tasks={tasks} />
}
