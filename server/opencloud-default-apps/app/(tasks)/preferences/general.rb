# frozen_string_literal: true

# /_apps/tasks/preferences/general — General [modal]
#
# Planify: src/Dialogs/Preferences/Pages/General.vala
#
# Project sort order, desktop-environment integration and date/time formatting; the rows are
# fixed, and the settings read and written are projects-sort-by, projects-ordered,
# run-on-startup, run-in-background (both WITH_LIBPORTAL only), clock-format, start-week and
# smart-date-recognition — the Ordered row is only sensitive when Sort by is Alphabetically.
# ── Planify's widget tree ──────────────────────────────────────────────────
#
# src/Dialogs/Preferences/Pages/General.vala
#
#   <Adw.NavigationPage>
#     <Adw.ToolbarView slot="child">
#       <Adw.HeaderBar />
#       <Gtk.ScrolledWindow slot="content">
#         <Gtk.Box slot="child">
#           <Adw.PreferencesGroup id="sort_setting_group">
#             <Adw.ComboRow id="sort_projects_row" />
#             <Adw.ComboRow id="sort_order_projects_row" />
#           </Adw.PreferencesGroup>
#           <Adw.PreferencesGroup id="de_group">
#             <Adw.ActionRow id="run_on_startup_row">
#               <Gtk.Switch slot="suffix" />
#             </Adw.ActionRow>
#             <Adw.ActionRow id="run_background_row">
#               <Gtk.Switch slot="suffix" />
#             </Adw.ActionRow>
#             <Adw.ActionRow id="search_provider_row" />
#           </Adw.PreferencesGroup>
#           <Adw.PreferencesGroup id="datetime_group">
#             <Adw.ComboRow id="clock_format_row" />
#             <Adw.ComboRow id="start_week_row" />
#             <Adw.ActionRow id="smart_date_recognition_row">
#               <Gtk.Switch slot="suffix" />
#             </Adw.ActionRow>
#           </Adw.PreferencesGroup>
#         </Gtk.Box>
#       </Gtk.ScrolledWindow>
#     </Adw.ToolbarView>
#   </Adw.NavigationPage>
#
#
# ── ReUI ─────────────────────────────────────────────────────────────────
#
# block   settings-3
# reui    @reui/frame
# shadcn  item  field  switch  select
# note    two `select` rows (sort by / ordered, the second disabled unless Sort by is Alphabetically),
#         two `select` date/time rows, three `switch` rows, and a plain `item` row for the shell search provider.
