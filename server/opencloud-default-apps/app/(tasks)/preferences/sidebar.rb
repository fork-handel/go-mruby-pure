# frozen_string_literal: true

# /_apps/tasks/preferences/sidebar — Sidebar [modal]
#
# Planify: src/Dialogs/Preferences/Pages/Sidebar.vala
#
# Sidebar chrome plus which built-in views appear in it and in what order: the three fixed rows
# drive show-tasks-count, pane-position and filters-list-view, and below them one draggable
# SidebarRow per built-in filter (Inbox, Today, Scheduled, Pinboard, Labels, Completed, Tomorrow,
# Anytime, Repeating, Unlabeled, All Items) ordered by, and writing back to, views-order-visible.
# ── Planify's widget tree ──────────────────────────────────────────────────
#
# src/Dialogs/Preferences/Pages/Sidebar.vala
#
#   <Adw.NavigationPage>
#     <Adw.ToolbarView slot="child">
#       <Adw.HeaderBar />
#       <ScrolledWindow slot="content">
#         <Gtk.Box slot="child">
#           <Adw.PreferencesGroup id="count_group">
#             <Adw.SwitchRow id="show_count_row" />
#             <Adw.SpinRow id="sidebar_width_row" />
#             <Adw.SwitchRow id="list_view_filters_row" />
#           </Adw.PreferencesGroup>
#           <HeaderItem id="views_group">
#             <SidebarRow />
#             ...
#           </HeaderItem>
#           <Gtk.Label />
#         </Gtk.Box>
#       </ScrolledWindow>
#     </Adw.ToolbarView>
#   </Adw.NavigationPage>
#
#   <Gtk.ListBoxRow id="SidebarRow">
#     <Gtk.Revealer id="main_revealer">
#       <ReorderChild slot="child">
#         <Adw.ActionRow id="action_row">
#           <Gtk.Image slot="prefix" />
#           <Gtk.Image slot="prefix" />
#           <Gtk.Switch id="check_button" slot="suffix" />
#         </Adw.ActionRow>
#       </ReorderChild>
#     </Gtk.Revealer>
#   </Gtk.ListBoxRow>
#
#
# ── ReUI ─────────────────────────────────────────────────────────────────
#
# block   settings-3  data-grid-drag-drop-1
# reui    @reui/frame  @reui/number-field  @reui/sortable
# shadcn  item  field  switch
# note    Three fixed rows (`switch`, @reui/number-field for pane-position, `switch`), then one @reui/sortable
#         row per built-in view, each a `switch` with a drag handle, writing back views-order-visible.
