# frozen_string_literal: true

# /_apps/tasks/preferences/home-view — Home View [modal]
#
# Planify: src/Dialogs/Preferences/Pages/HomeView.vala
#
# Picks the view shown at first launch: one radio row per built-in filter (Inbox, Today,
# Scheduled, Pinboard, Labels, All Items) followed by one group per source listing its
# non-archived projects, all in a single radio group whose selection is the home-view setting.
# ── Planify's widget tree ──────────────────────────────────────────────────
#
# src/Dialogs/Preferences/Pages/HomeView.vala
#
#   <Adw.NavigationPage>
#     <Adw.ToolbarView slot="child">
#       <Adw.HeaderBar />
#       <Gtk.ScrolledWindow slot="content">
#         <Gtk.Box slot="child">
#           <HeaderItem id="filters_group">
#             <HomeViewRow />
#             ...
#           </HeaderItem>
#           <HeaderItem id="source_group">
#             <HomeViewRow />
#             ...
#           </HeaderItem>
#           ...
#         </Gtk.Box>
#       </Gtk.ScrolledWindow>
#     </Adw.ToolbarView>
#   </Adw.NavigationPage>
#
#   <Gtk.ListBoxRow id="HomeViewRow">
#     <Adw.ActionRow slot="child">
#       <Gtk.Image slot="prefix" />
#       <IconColorProject slot="prefix" />
#       <Gtk.CheckButton id="radio_button" slot="suffix" />
#     </Adw.ActionRow>
#   </Gtk.ListBoxRow>
#
#
# ── ReUI ─────────────────────────────────────────────────────────────────
#
# block   settings-3  settings-9
# reui    @reui/frame  @reui/sortable
# shadcn  item  radio-group  collapsible
# note    One `radio-group` spanning every row: the built-in filters group plus a `collapsible` group per source
#         listing its projects. Rows carry a @reui/sortable handle, and the project rows an icon/colour prefix.
