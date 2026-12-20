# frozen_string_literal: true

# /_apps/tasks/preferences/appearance — Appearance [modal]
#
# Planify: src/Dialogs/Preferences/Pages/Appearance.vala
#
# Theme, accent colour and font size; verify_theme() decides what is visible — the three style
# rows and the placeholder label swap on system-appearance plus the resolved dark mode, the Dark
# Blue row goes insensitive under use-adwaita-colors, and the accent group only appears when the
# system supports accent colours. Settings: system-appearance, use-adwaita-colors,
# use-system-accent, appearance, dark-mode, font-scale.
# ── Planify's widget tree ──────────────────────────────────────────────────
#
# src/Dialogs/Preferences/Pages/Appearance.vala
#
#   <Adw.NavigationPage>
#     <Adw.ToolbarView slot="child">
#       <Adw.HeaderBar />
#       <Gtk.Box slot="content">
#         <Adw.PreferencesGroup id="system_appearance_group">
#           <Adw.ActionRow id="system_appearance_row">
#             <Gtk.Image slot="prefix" />
#             <Gtk.Switch slot="suffix" />
#           </Adw.ActionRow>
#           <Adw.ActionRow id="adwaita_colors_row">
#             <Gtk.Image slot="prefix" />
#             <Gtk.Switch slot="suffix" />
#           </Adw.ActionRow>
#         </Adw.PreferencesGroup>
#         <Adw.PreferencesGroup id="theme_group">
#           <Adw.ActionRow id="light_row">
#             <Adw.Avatar slot="prefix" />
#             <Gtk.CheckButton slot="suffix" />
#           </Adw.ActionRow>
#           <Adw.ActionRow id="dark_row">
#             <Adw.Avatar slot="prefix" />
#             <Gtk.CheckButton slot="suffix" />
#           </Adw.ActionRow>
#           <Adw.ActionRow id="blue_row">
#             <Adw.Avatar slot="prefix" />
#             <Gtk.CheckButton slot="suffix" />
#           </Adw.ActionRow>
#         </Adw.PreferencesGroup>
#         <Gtk.Revealer id="placeholder_revealer">
#           <Gtk.Label slot="child" />
#         </Gtk.Revealer>
#         <Adw.PreferencesGroup id="accent_group">
#           <Adw.ActionRow id="system_accent_row">
#             <Gtk.Image slot="prefix" />
#             <Gtk.Switch slot="suffix" />
#           </Adw.ActionRow>
#         </Adw.PreferencesGroup>
#         <Adw.PreferencesGroup id="font_size_group">
#           <Adw.ActionRow id="font_size_row">
#             <Gtk.Box slot="child">
#               <Gtk.Image />
#               <Gtk.Scale id="font_size_scale" />
#               <Gtk.Image />
#             </Gtk.Box>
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
# shadcn  item  field  switch  radio-group  avatar  slider
# note    Theme group is a `radio-group` of three rows with `avatar` swatches; font size is a `slider` row.
#         Accent group renders only where accent colours exist, and the theme group swaps for a placeholder line.
