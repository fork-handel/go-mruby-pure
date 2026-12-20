# frozen_string_literal: true

# /_apps/tasks/preferences — Preferences [modal]
#
# Planify: src/Dialogs/Preferences/PreferencesWindow.vala, src/Dialogs/Preferences/Pages/BasePage.vala
#
# The root of the preferences dialog: a fixed list of rows that either push a subpage, run an
# action, or open an external URL — nothing here is data-driven except the Appearance row's
# subtitle (the current theme name) and the Calendar Events row (compiled in only WITH_EVOLUTION).
# ── Planify's widget tree ──────────────────────────────────────────────────
#
# src/Dialogs/Preferences/PreferencesWindow.vala
#
#   <Adw.PreferencesDialog>
#     <Adw.PreferencesPage>
#       <Adw.PreferencesGroup id="accounts_group">
#         <Adw.ActionRow id="accounts_row" />                 <!-- dropped: no syncing -->
#       </Adw.PreferencesGroup>
#       <Adw.PreferencesGroup id="personalization_group">
#         <Adw.ActionRow id="home_page_row" />                -> /_apps/tasks/preferences/home-view
#         <Adw.ActionRow id="general_row" />                  -> /_apps/tasks/preferences/general
#         <Adw.ActionRow id="task_setting_row" />             -> /_apps/tasks/preferences/task-setting
#         <Adw.ActionRow id="sidebar_row" />                  -> /_apps/tasks/preferences/sidebar
#         <Adw.ActionRow id="appearance_row" />               -> /_apps/tasks/preferences/appearance
#         <Adw.ActionRow id="calendar_events_row" />          <!-- dropped: Evolution, no syncing -->
#         <Adw.ActionRow id="quick_add_row" />                -> /_apps/tasks/preferences/quick-add
#         <Adw.ActionRow id="backups_row" />                  -> /_apps/tasks/preferences/backup
#         <Adw.ActionRow id="tutorial_row" />                 -> no route; creates the tutorial project and toasts
#       </Adw.PreferencesGroup>
#       <Adw.PreferencesGroup id="collaboration_group">
#         <Adw.ActionRow id="supporting_us_row" />            -> /_apps/tasks/preferences/donate
#         <Adw.ActionRow id="issue_row" />                    -> external: Constants.ISSUE_URL
#         <TranslationRow />                                  -> external: Constants.WEBLATE_URL
#       </Adw.PreferencesGroup>
#       <Adw.PreferencesGroup id="reach_us_group">
#         <Adw.ActionRow id="contact_us_row" />               -> external: mailto Constants.CONTACT_US
#         <Adw.ActionRow id="mastodon_row" />                 -> external: Constants.MASTODON_URL
#         <Adw.ActionRow id="tweet_us_row" />                 -> external: Constants.TWITTER_URL
#         <Adw.ActionRow id="discord_row" />                  -> external: Constants.DISCORD_URL
#       </Adw.PreferencesGroup>
#       <Adw.PreferencesGroup id="privacy_group">
#         <Adw.ActionRow id="privacy_policy_row" />           -> external: Constants.PRIVACY_POLICY_URL
#         <Adw.ActionRow id="delete_row" />                   -> no route; confirm-and-clear-database alert
#       </Adw.PreferencesGroup>
#     </Adw.PreferencesPage>
#   </Adw.PreferencesDialog>
#
# src/Dialogs/Preferences/Pages/BasePage.vala
#
#   <Adw.NavigationPage>
#     <Adw.ToolbarView slot="child">
#       <Adw.HeaderBar />
#       <Gtk.ScrolledWindow slot="content" />
#     </Adw.ToolbarView>
#     <Adw.Toast />
#   </Adw.NavigationPage>
#
#
# ── ReUI ─────────────────────────────────────────────────────────────────
#
# block   settings-7  settings-3
# reui    @reui/frame
# shadcn  dialog  item  separator  button  progress
# note    ModalHost dialog shell with a side tab rail; each group is a @reui/frame of `item` nav rows
# linking to a subpage, an external URL, or the destructive Delete All Data alert. TranslationRow's LevelBar renders
# here as `progress`.
