# frozen_string_literal: true

# /_apps/tasks/scheduled — Scheduled
#
# Planify: src/Views/Scheduled/Scheduled.vala, src/Views/Scheduled/ScheduledSection.vala,
# src/Views/Scheduled/ScheduledOverdue.vala, src/Views/Scheduled/ScheduledDay.vala,
# src/Views/Scheduled/ScheduledRange.vala, src/Views/Scheduled/ScheduledMonth.vala, core/Objects/Filters/Scheduled.vala
#
# Everything still ahead, as one scrolling agenda of sections: add_days () appends exactly one overdue section, one day
# section per day from today through the next 7 (8–10 when only 1–3 days of the month would be left over), one range
# section covering the rest of that month when more than 3 days remain, and then 4 month sections —
# Objects.Filters.Scheduled contributes no widgets, only the title, icon, count and the priority/label filter bag every
# section's listbox filters against.
# ── Planify's widget tree ──────────────────────────────────────────────────
#
# src/Views/Scheduled/Scheduled.vala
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
#               </Gtk.Box>
#             </Gtk.Popover>
#           </Gtk.MenuButton>
#           <Gtk.Revealer id="indicator_revealer">
#             <Gtk.Grid />
#           </Gtk.Revealer>
#         </Gtk.Overlay>
#       </HeaderBar>
#       <Gtk.Overlay slot="content">
#         <ScrolledWindow id="scrolled_window">
#           <Adw.Clamp>
#             <Gtk.Box>
#               <Gtk.Box>
#                 <Gtk.Image />
#                 <Gtk.Label />
#               </Gtk.Box>
#               <FilterFlowBox />
#               <Adw.Bin>
#                 <Gtk.ListBox id="listbox">
#                   <ScheduledOverdue />
#                   <ScheduledDay />
#                   <ScheduledRange />
#                   <ScheduledMonth />
#                 </Gtk.ListBox>
#               </Adw.Bin>
#             </Gtk.Box>
#           </Adw.Clamp>
#         </ScrolledWindow>
#         <MagicButton slot="overlay" />
#       </Gtk.Overlay>
#     </Adw.ToolbarView>
#   </Adw.Bin>
#
# src/Views/Scheduled/ScheduledSection.vala
#
# The abstract row the four sections share: create_header () wraps whatever title
# widget the subclass passes, setup_events () appends a calendar list under it, and
# build_header_context_menu () is an empty popover the subclasses override.
#
#   <Gtk.ListBoxRow>
#     <Gtk.Box id="header_content">
#       <Gtk.Box>
#         <Gtk.Widget slot="title" />
#         <Gtk.MenuButton id="header_menu_button">
#           <Gtk.Popover slot="popover">
#             <Gtk.Box />
#           </Gtk.Popover>
#         </Gtk.MenuButton>
#       </Gtk.Box>
#       <Gtk.Separator />
#       <Gtk.Revealer id="event_list_revealer">
#         <EventsList id="event_list" />
#       </Gtk.Revealer>
#     </Gtk.Box>
#     <Gtk.Revealer id="listbox_revealer">
#       <Gtk.ListBox id="listbox">
#         <ItemRow />
#       </Gtk.ListBox>
#     </Gtk.Revealer>
#   </Gtk.ListBoxRow>
#
# src/Views/Scheduled/ScheduledOverdue.vala
#
# Adds the "Overdue" label plus a reschedule button to the shared header, and is the
# one section whose whole body sits in a revealer rather than just its listbox; its
# header menu stays the base class's empty popover.
#
#   <Gtk.ListBoxRow>
#     <Gtk.Revealer id="main_revealer">
#       <Gtk.Box>
#         <Adw.Bin>
#           <Gtk.Box id="header_content">
#             <Gtk.Box slot="title">
#               <Gtk.Label />
#               <ScheduleButton id="reschedule_button" />
#             </Gtk.Box>
#           </Gtk.Box>
#         </Adw.Bin>
#         <Adw.Bin>
#           <Gtk.ListBox id="listbox">
#             <ItemRow />
#           </Gtk.ListBox>
#         </Adw.Bin>
#       </Gtk.Box>
#     </Gtk.Revealer>
#   </Gtk.ListBoxRow>
#
# src/Views/Scheduled/ScheduledDay.vala
#
# Day number plus weekday name as the title, an "Add Task" header menu, a day
# EventsList, and a drop target on the header wrapper.
#
#   <Gtk.ListBoxRow>
#     <Gtk.Box>
#       <Adw.Bin id="header_content_wraper">
#         <Gtk.Box id="header_content">
#           <Gtk.Box slot="title">
#             <Gtk.Label />
#             <Gtk.Label />
#           </Gtk.Box>
#           <Gtk.Popover slot="header-menu">
#             <Gtk.Box>
#               <ContextMenu.MenuItem />
#             </Gtk.Box>
#           </Gtk.Popover>
#         </Gtk.Box>
#       </Adw.Bin>
#       <Gtk.Revealer id="listbox_revealer">
#         <Gtk.Grid>
#           <Gtk.ListBox id="listbox">
#             <ItemRow />
#           </Gtk.ListBox>
#         </Gtk.Grid>
#       </Gtk.Revealer>
#     </Gtk.Box>
#   </Gtk.ListBoxRow>
#
# src/Views/Scheduled/ScheduledRange.vala
#
# Same shape as the day section, with a month name and a "start - end" day range as
# the title and a range EventsList.
#
#   <Gtk.ListBoxRow>
#     <Gtk.Box>
#       <Adw.Bin id="header_content_wraper">
#         <Gtk.Box id="header_content">
#           <Gtk.Box slot="title">
#             <Gtk.Label />
#             <Gtk.Label />
#           </Gtk.Box>
#           <Gtk.Popover slot="header-menu">
#             <Gtk.Box>
#               <ContextMenu.MenuItem />
#             </Gtk.Box>
#           </Gtk.Popover>
#         </Gtk.Box>
#       </Adw.Bin>
#       <Gtk.Revealer id="listbox_revealer">
#         <Gtk.Grid>
#           <Gtk.ListBox id="listbox">
#             <ItemRow />
#           </Gtk.ListBox>
#         </Gtk.Grid>
#       </Gtk.Revealer>
#     </Gtk.Box>
#   </Gtk.ListBoxRow>
#
# src/Views/Scheduled/ScheduledMonth.vala
#
# Same shape again with the month name alone as the title and a month EventsList.
#
#   <Gtk.ListBoxRow>
#     <Gtk.Box>
#       <Adw.Bin id="header_content_wraper">
#         <Gtk.Box id="header_content">
#           <Gtk.Box slot="title">
#             <Gtk.Label />
#           </Gtk.Box>
#           <Gtk.Popover slot="header-menu">
#             <Gtk.Box>
#               <ContextMenu.MenuItem />
#             </Gtk.Box>
#           </Gtk.Popover>
#         </Gtk.Box>
#       </Adw.Bin>
#       <Gtk.Revealer id="listbox_revealer">
#         <Gtk.Grid>
#           <Gtk.ListBox id="listbox">
#             <ItemRow />
#           </Gtk.ListBox>
#         </Gtk.Grid>
#       </Gtk.Revealer>
#     </Gtk.Box>
#   </Gtk.ListBoxRow>
#
#
# ── ReUI ──────────────────────────────────────────────────────────────────
#
# block   schedule-1
# reui    @reui/data-grid  @reui/filters  @reui/frame
# shadcn  checkbox  badge  empty  collapsible  separator  popover  toggle-group  dropdown-menu
#         scroll-area
# note    One scrolling list of collapsible sections, not a calendar: overdue (header ScheduleButton),
#         the day sections, the month-remainder range, then four months — each a data-grid group row
#         with its own Add Task dropdown-menu and a drop target. Header filter popover is
#         @reui/filters (priority + labels). Per-section EventsList drops with Evolution.

get "/" do
  client = VIKUNJA.authenticated(VIKUNJA_TOKEN.empty? ? opencloud_access_token : VIKUNJA_TOKEN)

  # One page is enough for a list view, and the instance caps per_page at its max_items_per_page regardless.
  tasks = client.tasks(filter: "done = false", sort_by: ["due_date"]).take(50)

  render("scheduled", tasks: tasks.select{|task| !task.due_date.to_s.empty? && task.due_date != "0001-01-01T00:00:00Z"}.map(&:value))
end

__END__

import { TaskView, type Task } from "@/components/tasks/task-view"

export default function Scheduled({ tasks }: { tasks: Task[] }) {
  return <TaskView title="Scheduled" tasks={tasks} />
}
