# frozen_string_literal: true

# /_apps/tasks/preferences/donate — Support Planify [modal]
#
# Planify: src/Dialogs/Preferences/Pages/Donate.vala, src/Widgets/TranslationRow.vala
#
# A static pitch for supporting development: a hero block, four rows that each open an external
# donation URL (Patreon, PayPal, Liberapay, Ko-fi) and a thank-you card — nothing here is a
# setting and nothing varies. TranslationRow is built here but lives on the root preferences page,
# where its title, subtitle and level bar come from the current locale's translation coverage.
# ── Planify's widget tree ──────────────────────────────────────────────────
#
# src/Dialogs/Preferences/Pages/Donate.vala
#
#   <Adw.NavigationPage>
#     <Adw.ToolbarView slot="child">
#       <Adw.HeaderBar />
#       <Gtk.ScrolledWindow slot="content">
#         <Gtk.Box slot="child">
#           <Gtk.Box id="hero_box">
#             <Gtk.Label id="emoji_label" />
#             <Gtk.Label id="hero_title" />
#             <Gtk.Label id="hero_description" />
#           </Gtk.Box>
#           <Adw.PreferencesGroup id="group">
#             <Adw.ActionRow id="patreon_row">
#               <Gtk.Image slot="suffix" />
#             </Adw.ActionRow>
#             <Adw.ActionRow id="paypal_row">
#               <Gtk.Image slot="suffix" />
#             </Adw.ActionRow>
#             <Adw.ActionRow id="liberapay_row">
#               <Gtk.Image slot="suffix" />
#             </Adw.ActionRow>
#             <Adw.ActionRow id="kofi_row">
#               <Gtk.Image slot="suffix" />
#             </Adw.ActionRow>
#           </Adw.PreferencesGroup>
#           <Gtk.Box id="thanks_box">
#             <Gtk.Label id="thanks_label" />
#             <Gtk.Label id="thanks_description" />
#           </Gtk.Box>
#         </Gtk.Box>
#       </Gtk.ScrolledWindow>
#     </Adw.ToolbarView>
#   </Adw.NavigationPage>
#
# src/Widgets/TranslationRow.vala
#
#   <Adw.PreferencesRow>
#     <Gtk.Box slot="child">
#       <Gtk.Image id="icon" />
#       <Gtk.Box>
#         <Gtk.Label id="title" />
#         <Gtk.Label id="subtitle" />
#         <Gtk.LevelBar id="level_bar" />
#       </Gtk.Box>
#     </Gtk.Box>
#   </Adw.PreferencesRow>
#
#
# ── ReUI ─────────────────────────────────────────────────────────────────
#
# block   settings-3
# reui    @reui/frame
# shadcn  item  button  progress
# note    Static: a hero block, four `item` rows each opening an external donation URL, and a thank-you card.
#         TranslationRow is defined here but rendered on preferences.rb, where its LevelBar is a `progress`.
