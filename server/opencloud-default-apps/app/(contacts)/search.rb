# frozen_string_literal: true

# /_apps/contacts/search — Search Contacts
#
# Contacts: data/ui/contacts-main-window.blp (filter_entry), src/contacts-query-filter.vala,
# src/contacts-manual-filter.vala, src/contacts-app.vala (--search, --email, --individual)
#
# The same list under a query: the search entry's 500ms-debounced filter, as a URL.
# ── gnome-contacts' widget tree ────────────────────────────────────────────
#
# COMPONENT NAMES ONLY, extracted from the sources named below -- properties,
# bindings, styles and handlers are dropped. This is the STRUCTURE to rebuild,
# not a prescription: an Adw.ActionRow is a GTK list row, and what it becomes
# in shadcn/reui is the next decision, not one this records.
#
# Adw.* is libadwaita, which is where the patterns live (PreferencesPage ->
# PreferencesGroup -> ActionRow is GNOME's settings idiom). Gtk.* is plain
# GTK. A bare <Name> with no prefix is one of gnome-contacts' own widgets, and
# gets its own tree below if this view is where it is built.
#
# There is no search surface of its own upstream: the entry is a permanent
# toolbar of the list pane, and searching only swaps the Gtk.FilterListModel's
# query, so this route is index.rb's tree with a non-empty filter_entry. The
# QueryFilter and ManualFilter named above are Gtk.Filters, not widgets, and
# contribute no tree.
#
# data/ui/contacts-main-window.blp — the search toolbar plus the list it
# filters; the window shell is _layout.rb.
#
#   <Adw.ToolbarView>
#     <Adw.Bin slot="top">
#       <Gtk.SearchEntry slot="child" id="filter_entry" />
#     </Adw.Bin>
#     <Gtk.Stack id="list_pane_stack">
#       <Adw.Spinner />
#       <Gtk.Box id="list_pane">
#         <Adw.Bin id="contacts_list_container">
#           <ContactList />
#         </Adw.Bin>
#       </Gtk.Box>
#     </Gtk.Stack>
#   </Adw.ToolbarView>
#
# src/contacts-contact-list.vala — construct, not Blueprint. The list view is
# built first and the scrolled window wrapped around it afterwards, so the
# as-built order is the reverse of the as-written order.
#
#   <Adw.Bin id="ContactList">
#     <Gtk.ScrolledWindow slot="child">
#       <Gtk.ListView slot="child">
#         <Gtk.SignalListItemFactory />           <!-- item factory -->
#         <Gtk.SignalListItemFactory />           <!-- header factory -->
#       </Gtk.ListView>
#     </Gtk.ScrolledWindow>
#   </Adw.Bin>
#
#   <Gtk.Box id="ContactListRow">
#     <Avatar />
#     <Gtk.Label />
#     <Gtk.CheckButton />                         <!-- hidden outside select -->
#     <Gtk.GestureClick />
#     <Gtk.GestureLongPress />
#   </Gtk.Box>
#
#   <Gtk.ListHeader>
#     <Gtk.Label slot="child" />
#   </Gtk.ListHeader>
#
# A query does not suppress the section headers: the sorter still sections on
# is_favourite, so a filtered list can still show a "Favorites" header and an
# "All Contacts" one. There is no empty state for "no matches" upstream -- the
# list is simply empty, and the right pane keeps whatever page it had.
