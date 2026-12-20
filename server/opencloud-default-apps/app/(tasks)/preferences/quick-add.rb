# frozen_string_literal: true

# /_apps/tasks/preferences/quick-add — Quick Add [modal]
#
# Planify: src/Dialogs/Preferences/Pages/QuickAdd.vala
#
# How Quick Add opens, and what it prefills — the copyable command line is built from
# whether the app is Flatpak — and carries the two Quick Add settings, quick-add-save-last-project
# and quick-add-keep-properties.
# ── Planify's widget tree ──────────────────────────────────────────────────
#
# src/Dialogs/Preferences/Pages/QuickAdd.vala
#
#   <Adw.NavigationPage>
#     <Adw.ToolbarView slot="child">
#       <Adw.HeaderBar />
#       <Gtk.Box slot="content">
#         <Gtk.Label id="description_label" />
#         <Gtk.Label id="description2_label" />
#         <Adw.PreferencesGroup id="command_group">
#           <Adw.ActionRow id="command_entry">
#             <Gtk.Button slot="suffix" id="copy_button" />
#           </Adw.ActionRow>
#         </Adw.PreferencesGroup>
#         <Adw.PreferencesGroup id="settings_group">
#           <Adw.ActionRow id="save_last_row">
#             <Gtk.Switch slot="suffix" />
#           </Adw.ActionRow>
#           <Adw.ActionRow id="keep_properties_row">
#             <Gtk.Switch slot="suffix" />
#           </Adw.ActionRow>
#         </Adw.PreferencesGroup>
#       </Gtk.Box>
#     </Adw.ToolbarView>
#   </Adw.NavigationPage>
#
#
# ── ReUI ─────────────────────────────────────────────────────────────────
#
# block   settings-3
# reui    @reui/frame
# shadcn  item  field  switch  input-group  button  sonner
# note    Two prose paragraphs, then the Flatpak-dependent command line as a read-only `input-group` with a
#         copy `button` (`sonner` on copy), then two `switch` rows.
