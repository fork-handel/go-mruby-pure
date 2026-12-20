# frozen_string_literal: true

# /_apps/tasks/preferences/backup — Backups [modal]
#
# Planify: src/Dialogs/Preferences/Pages/Backup.vala, src/Services/BackupManager.vala, src/Objects/Backup.vala
#
# The Backups page of the preferences dialog (`Dialogs.Preferences.Pages.Backup`): automatic-backup
# and retention settings, the create/import buttons, and the paginated list of backup files found on
# disk — `BackupManager.backups` enumerates the backups directory for application/json files and
# `Objects.Backup.from_file` parses each one's title and date, so what the list shows is whatever
# files are in that folder, newest first, ten per page.
# ── Planify's widget tree ──────────────────────────────────────────────────
#
# src/Dialogs/Preferences/Pages/Backup.vala
#
#   <Adw.NavigationPage>
#     <Adw.ToolbarView>
#       <Adw.HeaderBar slot="top-bar" />
#       <Gtk.ScrolledWindow slot="content">
#         <Gtk.Box>
#           <Gtk.Label id="description_label" />
#           <Adw.PreferencesGroup id="auto_backup_group">
#             <Adw.SwitchRow id="auto_backup_row" />
#             <Adw.SpinRow id="max_backups_row" />
#           </Adw.PreferencesGroup>
#           <Gtk.Button id="add_button" />
#           <Gtk.Button id="import_button" />
#           <Gtk.Box id="backups_box">
#             <HeaderItem id="backups_group">
#               <BackupRow />
#             </HeaderItem>
#             <Adw.ToggleGroup id="pagination_group">
#               <Adw.Toggle />
#             </Adw.ToggleGroup>
#             <Adw.PreferencesGroup id="location_group">
#               <Adw.ActionRow id="location_row">
#                 <Gtk.Image slot="prefix" />
#                 <Gtk.Button id="open_folder_button" slot="suffix" />
#               </Adw.ActionRow>
#             </Adw.PreferencesGroup>
#           </Gtk.Box>
#           <Gtk.Box id="extra_locations_box">
#             <HeaderItem id="extra_group">
#               <Gtk.Button id="add_folder_button" slot="widget-end" />
#               <ExtraFolderRow />
#             </HeaderItem>
#             <Gtk.Label id="extra_location_label" />
#           </Gtk.Box>
#           <HeaderItem id="migrate_group">
#             <Gtk.Button id="import_planner_button" />
#           </HeaderItem>
#         </Gtk.Box>
#       </Gtk.ScrolledWindow>
#     </Adw.ToolbarView>
#   </Adw.NavigationPage>
#
#   <BackupRow>
#     <Gtk.ListBoxRow>
#       <Gtk.Revealer id="main_revealer">
#         <Gtk.Box id="content_box">
#           <Gtk.Image />
#           <Gtk.Label id="name_label" />
#           <Gtk.Box id="end_box">
#             <Gtk.MenuButton id="menu_button">
#               <Gtk.Popover id="menu_popover" slot="popover">
#                 <Gtk.Box id="menu_box">
#                   <Widgets.ContextMenu.MenuItem id="download_item" />
#                   <Widgets.ContextMenu.MenuSeparator />
#                   <Widgets.ContextMenu.MenuItem id="delete_item" />
#                 </Gtk.Box>
#               </Gtk.Popover>
#             </Gtk.MenuButton>
#             <Gtk.Image id="next_icon" />
#           </Gtk.Box>
#         </Gtk.Box>
#       </Gtk.Revealer>
#     </Gtk.ListBoxRow>
#   </BackupRow>
#
#   <ExtraFolderRow>
#     <Gtk.ListBoxRow>
#       <Gtk.Revealer id="main_revealer">
#         <Gtk.Box id="content_box">
#           <Gtk.Image />
#           <Gtk.Label id="path_label" />
#           <Gtk.Button id="delete_button" />
#         </Gtk.Box>
#       </Gtk.Revealer>
#     </Gtk.ListBoxRow>
#   </ExtraFolderRow>
#
# core/Layouts/HeaderItem.vala
#
#   <HeaderItem>
#     <Adw.Bin>
#       <Gtk.Revealer id="content_revealer">
#         <Gtk.Box id="content_box">
#           <Gtk.Box id="header_box">
#             <Gtk.Box id="header_label_box">
#               <Gtk.Label id="header_label" />
#               <Gtk.Revealer id="subheader_revealer">
#                 <Gtk.Label id="subheader_label" />
#               </Gtk.Revealer>
#             </Gtk.Box>
#             <Gtk.Box id="action_box" />
#           </Gtk.Box>
#           <Gtk.Revealer id="separator_revealer">
#             <Gtk.Separator />
#           </Gtk.Revealer>
#           <Gtk.ListBox id="listbox">
#             <Adw.Bin slot="placeholder">
#               <Gtk.Label id="placeholder_label" />
#             </Adw.Bin>
#           </Gtk.ListBox>
#           <Gtk.Revealer id="drop_target_end_revealer">
#             <Gtk.Grid id="drop_target_end" />
#           </Gtk.Revealer>
#         </Gtk.Box>
#       </Gtk.Revealer>
#     </Adw.Bin>
#   </HeaderItem>
#
# core/Widgets/ContextMenu/MenuItem.vala
#
#   <Widgets.ContextMenu.MenuItem>
#     <Gtk.Button>
#       <Gtk.Box id="content_box">
#         <Gtk.Revealer id="menu_icon_revealer">
#           <Gtk.Image id="menu_icon" />
#         </Gtk.Revealer>
#         <Gtk.Box id="title_box">
#           <Gtk.Label id="menu_title" />
#           <Gtk.Revealer id="subtitle_revealer">
#             <Gtk.Label id="subtitle_label" />
#           </Gtk.Revealer>
#         </Gtk.Box>
#         <Gtk.Box id="end_box">
#           <Gtk.Revealer id="secondary_label_revealer">
#             <Gtk.Label id="secondary_label" />
#           </Gtk.Revealer>
#           <Gtk.Revealer id="badge_revealer">
#             <Gtk.Label id="badge_label" />
#           </Gtk.Revealer>
#           <Gtk.Revealer id="loading_revealer">
#             <Adw.Spinner />
#           </Gtk.Revealer>
#           <Gtk.Revealer id="select_revealer">
#             <Gtk.Image />
#           </Gtk.Revealer>
#           <Gtk.Revealer id="arrow_revealer">
#             <Gtk.Image />
#           </Gtk.Revealer>
#         </Gtk.Box>
#       </Gtk.Box>
#     </Gtk.Button>
#   </Widgets.ContextMenu.MenuItem>
#
#   <Widgets.ContextMenu.MenuSeparator>
#     <Adw.Bin>
#       <Gtk.Separator />
#     </Adw.Bin>
#   </Widgets.ContextMenu.MenuSeparator>
#
#
# ── ReUI ─────────────────────────────────────────────────────────────────
#
# block   settings-3  settings-8
# reui    @reui/frame  @reui/number-field
# shadcn  item  switch  dropdown-menu  button  pagination  empty
# note    Auto-backup `switch` + @reui/number-field retention rows, Create/Import buttons, then the backups
# list: `item` rows with a `dropdown-menu` (download, delete), `pagination` for the ten-per-page toggle group, `empty`
# when none.
