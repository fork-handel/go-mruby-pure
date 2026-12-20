# frozen_string_literal: true

# /_apps/tasks/preferences/task-setting — Task Settings [modal]
#
# Planify: src/Dialogs/Preferences/Pages/TaskSetting.vala
#
# How tasks behave everywhere in the app, as a fixed General group plus a Reminders group; the
# settings read and written are complete-task, default-priority, underline-completed-tasks,
# new-tasks-position, always-show-completed-subtasks, task-complete-tone, open-task-sidebar,
# attention-at-one (insensitive while open-task-sidebar is on), enable-markdown-formatting,
# always-show-details-sidebar, spell-checking-enabled, automatic-reminders-enabled and
# automatic-reminders (insensitive until reminders are enabled).
# ── Planify's widget tree ──────────────────────────────────────────────────
#
# src/Dialogs/Preferences/Pages/TaskSetting.vala
#
#   <Adw.NavigationPage>
#     <Adw.ToolbarView slot="child">
#       <Adw.HeaderBar />
#       <Gtk.ScrolledWindow slot="content">
#         <Gtk.Box slot="child">
#           <Adw.PreferencesGroup id="group">
#             <ComboWrapRow id="complete_tasks_row" />
#             <Adw.ComboRow id="default_priority_row" />
#             <Adw.ActionRow id="underline_completed_row">
#               <Gtk.Switch slot="suffix" />
#             </Adw.ActionRow>
#             <Adw.ComboRow id="tasks_position_row" />
#             <Adw.SwitchRow id="show_completed_subtasks" />
#             <Adw.SwitchRow id="task_complete_tone" />
#             <Adw.SwitchRow id="open_task_sidebar" />
#             <Adw.SwitchRow id="attention_at_one" />
#             <Adw.SwitchRow id="markdown_item" />
#             <Adw.SwitchRow id="always_show_sidebar_item" />
#             <Adw.SwitchRow id="spell_checking_item" />
#           </Adw.PreferencesGroup>
#           <Adw.PreferencesGroup id="reminders_group">
#             <Adw.SwitchRow id="automatic_reminders" />
#             <ComboWrapRow id="reminders_comborow" />
#           </Adw.PreferencesGroup>
#         </Gtk.Box>
#       </Gtk.ScrolledWindow>
#     </Adw.ToolbarView>
#   </Adw.NavigationPage>
#
# src/Widgets/ComboWrapRow.vala
#
#   <Adw.PreferencesRow>
#     <Gtk.Box slot="child">
#       <Gtk.Box>
#         <Gtk.Label id="title" />
#         <Gtk.Label id="subtitle" />
#       </Gtk.Box>
#       <Adw.WrapBox>
#         <Gtk.Button />
#         ...
#       </Adw.WrapBox>
#     </Gtk.Box>
#   </Adw.PreferencesRow>
#
#
# ── ReUI ─────────────────────────────────────────────────────────────────
#
# block   settings-3
# reui    @reui/frame
# shadcn  item  field  switch  select  toggle-group
# note    Mostly `switch` rows; three `select` rows, and ComboWrapRow (an Adw.WrapBox of buttons) is a
#         `toggle-group`. Attention-at-one and the reminders toggle-group are disabled by the row above them.
