# frozen_string_literal: true

# /_apps/tasks/preferences/backup/[backupId]/restore — Restore Backup [modal]
#
# Planify: src/Dialogs/Preferences/Pages/Backup.vala (ImportView)
#
# The Restore Backup page (the nested `ImportView` class in Backup.vala), pushed as a subpage once a
# backup parses: it shows the backup's file title and the row counts taken from the parsed
# `Objects.Backup` collections — sources, projects, sections, items, labels — under a banner warning
# that restoring replaces the current data.
# ── Planify's widget tree ──────────────────────────────────────────────────
#
# src/Dialogs/Preferences/Pages/Backup.vala
#
#   <Adw.NavigationPage>
#     <Adw.ToolbarView>
#       <Adw.HeaderBar slot="top-bar" />
#       <Adw.Banner slot="top-bar" />
#       <Gtk.ScrolledWindow slot="content">
#         <Adw.Clamp>
#           <Gtk.Box id="content_box">
#             <Gtk.Label id="title" />
#             <Gtk.Label id="subtitle" />
#             <Adw.PreferencesGroup id="collection_group">
#               <Adw.ActionRow id="sources_row">
#                 <Gtk.Label slot="suffix" />
#               </Adw.ActionRow>
#               <Adw.ActionRow id="projects_row">
#                 <Gtk.Label slot="suffix" />
#               </Adw.ActionRow>
#               <Adw.ActionRow id="sections_row">
#                 <Gtk.Label slot="suffix" />
#               </Adw.ActionRow>
#               <Adw.ActionRow id="items_row">
#                 <Gtk.Label slot="suffix" />
#               </Adw.ActionRow>
#               <Adw.ActionRow id="labels_row">
#                 <Gtk.Label slot="suffix" />
#               </Adw.ActionRow>
#             </Adw.PreferencesGroup>
#             <Gtk.Box id="buttons_box">
#               <LoadingButton id="confirm_button" />
#             </Gtk.Box>
#           </Gtk.Box>
#         </Adw.Clamp>
#       </Gtk.ScrolledWindow>
#     </Adw.ToolbarView>
#   </Adw.NavigationPage>
#
# core/Widgets/LoadingButton.vala
#
#   <LoadingButton>
#     <Gtk.Button>
#       <Gtk.Stack id="submit_stack">
#         <Adw.Spinner id="submit_spinner" />
#         <Gtk.Label />
#         <Gtk.Image id="icon" />
#       </Gtk.Stack>
#     </Gtk.Button>
#   </LoadingButton>
#
#
# ── ReUI ─────────────────────────────────────────────────────────────────
#
# block   wizard-1
# reui    @reui/stepper
# shadcn  item  field  button  spinner  alert
# note    Adw.Banner is an `alert` above the step; title/subtitle then five count `item` rows (sources,
#         projects, sections, items, labels); LoadingButton is `button` + `spinner` gating the confirm step.
