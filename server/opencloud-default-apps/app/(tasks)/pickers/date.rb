# frozen_string_literal: true

# /_apps/tasks/pickers/date — When? [modal]
#
# Planify: src/Dialogs/DatePicker.vala, core/Widgets/DateTimePicker, core/Widgets/Calendar,
# core/Widgets/DeadlineButton.vala
#
# Picks the one date a caller asked for — a task's due date, a project's deadline, or
# a recurrence's end date — and the caller decides what it means: the dialog only
# carries `title`, an incoming `datetime`, and a `clear` flag that reveals "No Date",
# and hands back `datetime` (or null) on `date_changed`. Call sites, all presenting
# over `main_window`, so each is the background page the modal sits over:
# src/Views/Project/List.vala ("When?", project due date, from the list view's due
# chip → projects/[projectId]/list), src/Views/Project/Board.vala (same, over
# projects/[projectId]/board), src/Views/Project/Project.vala ("Project Deadline",
# from the project's context menu → projects/[projectId]), and
# src/Layouts/ItemRow.vala ("Pick a Date", from a row's context menu → whichever list
# view the row is in: today, scheduled, inbox, projects/[projectId]/list, …).
# Two more shells exist for the same job and are NOT this dialog: the
# DateTimePicker Gtk.Popover, which is what ScheduleButton hangs off (item detail,
# QuickAddCore, MultiSelectToolbar) and which adds time, repeat and a scrolling
# month list; and DeadlineButton's own Gtk.Popover (item detail, items/[itemId]),
# which is a deadline-only calendar with its own suggestions and a Delete button.
# ── Planify's widget tree ──────────────────────────────────────────────────
#
# src/Dialogs/DatePicker.vala
#
#   <Adw.Dialog>
#     <Adw.ToolbarView slot="child">
#       <Adw.HeaderBar slot="top" />
#       <Gtk.Box slot="top">
#         <Gtk.SearchEntry />
#       </Gtk.Box>
#       <Adw.Clamp slot="content">
#         <Gtk.Box>
#           <Adw.WrapBox id="suggested_date_box">
#             <Gtk.Button>
#               <Gtk.Box>
#                 <Gtk.Image />
#                 <Gtk.Label />
#               </Gtk.Box>
#             </Gtk.Button>
#           </Adw.WrapBox>
#           <Gtk.Revealer id="clear_revealer">
#             <ContextMenu.MenuItem id="no_date_item" />
#           </Gtk.Revealer>
#           <Adw.Bin>
#             <Calendar id="calendar_view" />
#           </Adw.Bin>
#           <LoadingButton id="done_button" />
#         </Gtk.Box>
#       </Adw.Clamp>
#     </Adw.ToolbarView>
#   </Adw.Dialog>
#
# core/Widgets/Calendar/Calendar.vala
#
#   <Gtk.Box>
#     <CalendarHeader />
#     <CalendarWeek />
#     <CalendarView />
#   </Gtk.Box>
#
# core/Widgets/Calendar/CalendarHeader.vala
#
#   <Gtk.Box>
#     <Gtk.Button id="center_button">
#       <Gtk.Box>
#         <Gtk.Label id="month_label" />
#         <Gtk.Label id="year_label" />
#       </Gtk.Box>
#     </Gtk.Button>
#     <Gtk.Button id="left_button" />
#     <Gtk.Button id="right_button" />
#   </Gtk.Box>
#
# core/Widgets/Calendar/CalendarWeek.vala
#
#   <Gtk.Box>
#     <Gtk.Label />
#   </Gtk.Box>
#
# core/Widgets/Calendar/CalendarView.vala
#
#   <Adw.Bin>
#     <Gtk.Grid id="days_grid">
#       <CalendarDay />
#     </Gtk.Grid>
#   </Adw.Bin>
#
# core/Widgets/Calendar/CalendarDay.vala
#
#   <Adw.Bin>
#     <Gtk.Button>
#       <Gtk.Box>
#         <Gtk.Label id="month_label" />
#         <Gtk.Label id="day_label" />
#       </Gtk.Box>
#     </Gtk.Button>
#   </Adw.Bin>
#
# core/Widgets/DateTimePicker/DateTimePicker.vala
#
#   <Gtk.Popover>
#     <Gtk.Stack id="main_stack">
#       <Gtk.Overlay id="main_overlay" slot="main">
#         <Adw.ToolbarView>
#           <Gtk.Box slot="top">
#             <Gtk.SearchEntry />
#           </Gtk.Box>
#           <Gtk.ScrolledWindow slot="content">
#             <Gtk.Box>
#               <Adw.WrapBox id="suggested_date_box">
#                 <SuggestedDate />
#                 <NoDateButton id="no_date_button" />
#               </Adw.WrapBox>
#               <ContextMenu.MenuSeparator />
#               <CalendarMonth id="calendar_view" />
#               <ContextMenu.MenuSeparator />
#               <OptionButton id="time_option_button" />
#               <OptionButton id="repeat_option_button" />
#             </Gtk.Box>
#           </Gtk.ScrolledWindow>
#         </Adw.ToolbarView>
#         <Adw.Bin id="dimming_widget" slot="overlay" />
#         <Gtk.Revealer id="time_option_revealer" slot="overlay">
#           <Adw.Bin>
#             <Gtk.Box>
#               <TimePicker id="time_picker" />
#               <Gtk.Button />
#             </Gtk.Box>
#           </Adw.Bin>
#         </Gtk.Revealer>
#         <Gtk.Revealer id="repeat_option_revealer" slot="overlay">
#           <Adw.Bin>
#             <Gtk.Box>
#               <ContextMenu.MenuItem />
#               <ContextMenu.MenuSeparator />
#               <ContextMenu.MenuItem />
#             </Gtk.Box>
#           </Adw.Bin>
#         </Gtk.Revealer>
#       </Gtk.Overlay>
#       <Adw.ToolbarView slot="calendar">
#         <Gtk.Button slot="top" />
#         <CalendarScroll id="calendar_scroll_view" slot="content" />
#       </Adw.ToolbarView>
#       <Adw.ToolbarView slot="repeat-config">
#         <Gtk.Button slot="top" />
#         <RepeatConfig id="repeat_config_widget" slot="content" />
#       </Adw.ToolbarView>
#     </Gtk.Stack>
#   </Gtk.Popover>
#
#   <SuggestedDate>
#     <Adw.Bin>
#       <Gtk.Button>
#         <Gtk.Box>
#           <Gtk.Image id="date_icon" />
#           <Gtk.Label id="date_label" />
#         </Gtk.Box>
#       </Gtk.Button>
#     </Adw.Bin>
#
#   <NoDateButton>
#     <Adw.Bin>
#       <Gtk.Button>
#         <Gtk.Box>
#           <Gtk.Image />
#           <Gtk.Label />
#         </Gtk.Box>
#       </Gtk.Button>
#     </Adw.Bin>
#
#   <OptionButton>
#     <Gtk.Box>
#       <Gtk.Button id="main_button">
#         <Gtk.Box>
#           <Gtk.Image />
#           <Gtk.Label id="label" />
#           <Gtk.Image id="add_icon" />
#         </Gtk.Box>
#       </Gtk.Button>
#       <Gtk.Revealer id="clear_revealer">
#         <Gtk.Button />
#       </Gtk.Revealer>
#     </Gtk.Box>
#
# core/Widgets/DateTimePicker/TimePicker.vala
#
#   <Adw.Bin>
#     <Gtk.Entry id="time_entry" />
#   </Adw.Bin>
#
# core/Widgets/DateTimePicker/RepeatConfig.vala
#
#   <Adw.NavigationPage>
#     <Gtk.Overlay slot="child">
#       <Gtk.Box id="content_box">
#         <Gtk.Box>
#           <Gtk.Label id="repeat_label" />
#         </Gtk.Box>
#         <Gtk.Label />
#         <Gtk.Box>
#           <Gtk.SpinButton id="recurrency_interval" />
#           <Gtk.Button id="recurrency_type_button">
#             <Gtk.Box>
#               <Gtk.Label id="recurrency_type_label" />
#               <Gtk.Image />
#             </Gtk.Box>
#           </Gtk.Button>
#         </Gtk.Box>
#         <Gtk.Revealer id="weeks_revealer">
#           <Gtk.Box>
#             <Gtk.ToggleButton />
#           </Gtk.Box>
#         </Gtk.Revealer>
#         <Gtk.Revealer id="last_day_revealer">
#           <Gtk.CheckButton id="last_day_check" />
#         </Gtk.Revealer>
#         <Gtk.CheckButton id="from_completion_check" />
#         <Gtk.Label />
#         <Gtk.Box id="ends_grid">
#           <Gtk.ToggleButton id="never_button" />
#           <Gtk.ToggleButton id="on_button" />
#           <Gtk.ToggleButton id="after_button" />
#         </Gtk.Box>
#         <Gtk.Stack id="ends_stack">
#           <Gtk.Label slot="never" />
#           <Gtk.Button id="datepicker_button" slot="on">
#             <Gtk.Box>
#               <Gtk.Label id="datepicker_label" />
#               <Gtk.Image />
#             </Gtk.Box>
#           </Gtk.Button>
#           <Gtk.SpinButton id="count_interval" slot="after" />
#         </Gtk.Stack>
#         <LoadingButton />
#       </Gtk.Box>
#       <Adw.Bin id="dimming_widget" slot="overlay" />
#       <Gtk.Revealer id="recurrency_type_revealer" slot="overlay">
#         <Adw.Bin>
#           <Gtk.Box>
#             <ContextMenu.MenuItem />
#           </Gtk.Box>
#         </Adw.Bin>
#       </Gtk.Revealer>
#       <Gtk.Revealer id="calendar_revealer" slot="overlay">
#         <Adw.Bin>
#           <Calendar id="calendar" />
#         </Adw.Bin>
#       </Gtk.Revealer>
#     </Gtk.Overlay>
#   </Adw.NavigationPage>
#
# core/Widgets/Calendar/CalendarMonth.vala
#
#   <Gtk.Box>
#     <CalendarWeek />
#     <Gtk.Grid id="days_grid">
#       <CalendarDay />
#     </Gtk.Grid>
#     <ContextMenu.MenuItem id="date_item" />
#   </Gtk.Box>
#
# core/Widgets/Calendar/CalendarScroll.vala
#
#   <Adw.Bin>
#     <Gtk.Overlay slot="child">
#       <Gtk.ScrolledWindow id="scrolled_window">
#         <Gtk.Box id="content_box">
#           <MonthSection />
#         </Gtk.Box>
#       </Gtk.ScrolledWindow>
#       <Gtk.Revealer slot="overlay">
#         <Gtk.Button />
#       </Gtk.Revealer>
#     </Gtk.Overlay>
#   </Adw.Bin>
#
#   <MonthSection>
#     <Adw.Bin>
#       <Gtk.Box>
#         <Gtk.Label id="month_label" />
#         <CalendarWeek />
#         <Gtk.Grid id="days_grid">
#           <DayItem />
#         </Gtk.Grid>
#         <Gtk.Separator />
#       </Gtk.Box>
#     </Adw.Bin>
#
#   <DayItem>
#     <Adw.Bin>
#       <Gtk.Button />
#     </Adw.Bin>
#
# core/Widgets/DateTimePicker/ScheduleButton.vala
#
#   <Gtk.Grid>                                   # ScheduleButton ()
#     <Gtk.MenuButton>
#       <DateTimePicker slot="popover" />
#       <Gtk.Box id="schedule_box">
#         <Gtk.Image id="due_image" />
#         <Gtk.Label id="due_label" />
#       </Gtk.Box>
#     </Gtk.MenuButton>
#     <Gtk.Revealer id="clear_revealer">
#       <Gtk.Button />
#     </Gtk.Revealer>
#   </Gtk.Grid>
#
#   <Gtk.Grid>                                   # ScheduleButton.for_board ()
#     <Gtk.MenuButton>
#       <DateTimePicker slot="popover" />
#       <Gtk.Grid>
#         <Gtk.Image id="due_image" />
#         <Gtk.Label />
#         <Gtk.Label id="due_label" />
#       </Gtk.Grid>
#     </Gtk.MenuButton>
#   </Gtk.Grid>
#
# core/Widgets/DeadlineButton.vala
#
#   <Adw.Bin>
#     <Gtk.Revealer id="main_revealer">
#       <Gtk.MenuButton>
#         <Gtk.Popover slot="popover">
#           <Gtk.ScrolledWindow>
#             <Gtk.Box>
#               <Adw.WrapBox>
#                 <Gtk.Button>
#                   <Gtk.Label />
#                 </Gtk.Button>
#               </Adw.WrapBox>
#               <ContextMenu.MenuSeparator />
#               <Calendar id="calendar_view" />
#               <Gtk.Revealer id="delete_revealer">
#                 <Gtk.Button />
#               </Gtk.Revealer>
#             </Gtk.Box>
#           </Gtk.ScrolledWindow>
#         </Gtk.Popover>
#         # one of the three children below, by DeadlineButtonType: BUTTON, BUTTON_DETAIL, CARD
#         <Gtk.Image id="deadline_icon" />
#         <Gtk.Box>
#           <Gtk.Image id="deadline_icon" />
#           <Gtk.Label id="deadline_date_label" />
#           <Gtk.Label id="deadline_relative_label" />
#         </Gtk.Box>
#         <Gtk.Grid>
#           <Gtk.Image id="deadline_icon" />
#           <Gtk.Label />
#           <Gtk.Label id="deadline_label" />
#         </Gtk.Grid>
#       </Gtk.MenuButton>
#     </Gtk.Revealer>
#   </Adw.Bin>
#
#
# ── ReUI ───────────────────────────────────────────────────────────────────
#
# block   schedule-10
# reui    @reui/date-selector  @reui/time-picker
# shadcn  dialog  calendar  button-group  input-group  item
# note    schedule-10's quick rows are Planify's suggested dates; `clear` adds a No Date
#         item. The DateTimePicker / DeadlineButton shells are the same contents in a
#         `popover` on the item views, not separate routes.
