# frozen_string_literal: true

# /_apps/tasks/pickers/reminders — Reminders [modal]
#
# Planify: core/Widgets/ReminderPicker, core/Objects/Reminder.vala
#
# Lists the absolute reminders already on a task and adds another, and what it shows
# is decided by which page of its Adw.NavigationView is on top: "main" is the list
# with a "+" that pushes "picker" (a calendar plus a time entry and an "Add Reminder"
# button, refusing a time in the past and a time already taken), while setting
# `suggestions_view` pushes "suggestions" instead — the fixed in 5 / 15 / 30 minutes,
# 1 / 3 / 6 hours menu, which inserts a reminder and dismisses in one click. The
# `is_creating` flag decides what a delete means: on a saved task a removed
# ReminderRow deletes the Objects.Reminder outright, while on a task being composed
# it only drops it from the pending set. Each reminder carries a ReminderType
# (ABSOLUTE, whose `due` datetime this picker writes; or RELATIVE, an `mm_offset`
# before the task's own due date, which only sync produces — see
# core/Objects/Reminder.vala).
# Planify has no dialog for this at all: every call site is the ReminderPicker
# Gtk.Popover hanging off a ReminderButton, so the port's one route stands in for
# all three — src/Layouts/ItemRow.vala (`ReminderButton ()`, the expanded row's
# alarm button, over whichever list view the row is in), src/Layouts/ItemSidebarView.vala
# (`ReminderButton.for_board ()`, the item detail card, over items/[itemId]), and
# core/QuickAddCore.vala (`ReminderButton (true)`, i.e. is_creating, over items/new
# and the quick-add bar on any view). ReminderButton's own `reminder_added` /
# `reminder_deleted` is what the caller persists, and its indicator dot just mirrors
# `has_reminders`.
# ── Planify's widget tree ──────────────────────────────────────────────────
#
# core/Widgets/ReminderPicker/ReminderPicker.vala
#
#   <Gtk.Popover>
#     <Adw.NavigationView id="navigation_view">
#       <Adw.NavigationPage slot="listbox">
#         <Gtk.ScrolledWindow>
#           <HeaderItem id="reminders_view">
#             <Gtk.Button slot="end" />
#             <ReminderRow />
#           </HeaderItem>
#         </Gtk.ScrolledWindow>
#       </Adw.NavigationPage>
#       <Adw.NavigationPage slot="picker">
#         <Adw.ToolbarView>
#           <Adw.HeaderBar slot="top" />
#           <Gtk.Box slot="content">
#             <Calendar id="calendar" />
#             <Gtk.Separator />
#             <Gtk.Box>
#               <Gtk.Image />
#               <Gtk.Label />
#               <TimePicker id="time_picker" />
#             </Gtk.Box>
#             <Gtk.Revealer id="error_revealer">
#               <Gtk.Label id="error_label" />
#             </Gtk.Revealer>
#             <LoadingButton id="submit_button" />
#           </Gtk.Box>
#         </Adw.ToolbarView>
#       </Adw.NavigationPage>
#       <Adw.NavigationPage slot="suggestions">
#         <Gtk.Box>
#           <ContextMenu.MenuItem />
#         </Gtk.Box>
#       </Adw.NavigationPage>
#     </Adw.NavigationView>
#   </Gtk.Popover>
#
# core/Widgets/ReminderPicker/ReminderRow.vala
#
#   <Gtk.ListBoxRow>
#     <Gtk.Revealer id="main_revealer">
#       <Gtk.Box>
#         <Gtk.Image />
#         <Gtk.Label />
#         <LoadingButton />
#       </Gtk.Box>
#     </Gtk.Revealer>
#   </Gtk.ListBoxRow>
#
# core/Widgets/ReminderPicker/ReminderButton.vala
#
#   <Adw.Bin>                                    # ReminderButton ()
#     <Gtk.Overlay>
#       <Gtk.MenuButton id="button">
#         <ReminderPicker slot="popover" />
#       </Gtk.MenuButton>
#       <Gtk.Revealer id="indicator_revealer" slot="overlay">
#         <Gtk.Grid />
#       </Gtk.Revealer>
#     </Gtk.Overlay>
#   </Adw.Bin>
#
#   <Adw.Bin>                                    # ReminderButton.for_board ()
#     <Gtk.MenuButton id="button">
#       <ReminderPicker slot="popover" />
#       <Gtk.Grid>
#         <Gtk.Image />
#         <Gtk.Label />
#         <Gtk.Label id="value_label" />
#       </Gtk.Grid>
#     </Gtk.MenuButton>
#   </Adw.Bin>
#
#
# ── ReUI ───────────────────────────────────────────────────────────────────
#
# block   schedule-10
# reui    @reui/date-selector  @reui/time-picker  @reui/number-field
# shadcn  dialog  calendar  item  dropdown-menu  button
# note    three pages in one dialog: the reminder list, the calendar + time page, and the fixed
#         5/15/30 min, 1/3/6 h suggestions. @reui/number-field is the RELATIVE mm_offset
#         (sync-only, read-back).
