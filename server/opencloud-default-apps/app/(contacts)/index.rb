# frozen_string_literal: true

# /_apps/contacts — Contacts
#
# Contacts: data/ui/contacts-main-window.blp (list_pane), data/ui/contacts-contact-pane.blp (none_selected_page),
# src/contacts-contact-list.vala, src/contacts-store.vala
#
# The contact list with nothing selected: the sorted, filtered roster beside the "Select a
# Contact" empty state.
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
# data/ui/contacts-main-window.blp — the list pane only; the window shell
# around it is _layout.rb. The stack has two pages, a spinner until the store
# is quiescent and the list after show_contact_list() switches it, so both are
# this one route.
#
#   <Gtk.Stack id="list_pane_stack">
#     <Adw.Spinner />
#     <Gtk.Box id="list_pane">
#       <Adw.Bin id="contacts_list_container">
#         <ContactList />
#       </Adw.Bin>
#     </Gtk.Box>
#   </Gtk.Stack>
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
# src/contacts-contact-list.vala — ContactListRow, the private nested class
# the item factory sets up as each Gtk.ListItem's child.
#
#   <Gtk.Box id="ContactListRow">
#     <Avatar />
#     <Gtk.Label />
#     <Gtk.CheckButton />                         <!-- hidden outside select -->
#     <Gtk.GestureClick />
#     <Gtk.GestureLongPress />
#   </Gtk.Box>
#
# src/contacts-contact-list.vala — on_create_header, the header factory's
# Gtk.ListHeader child, bound to "Favorites" or "All Contacts".
#
#   <Gtk.ListHeader>
#     <Gtk.Label slot="child" />
#   </Gtk.ListHeader>
#
# src/contacts-avatar.vala — construct, not Blueprint.
#
#   <Adw.Bin id="Avatar">
#     <Adw.Avatar slot="child" />
#   </Adw.Bin>
#
# data/ui/contacts-contact-pane.blp — the right pane is one Gtk.Stack of three
# pages; this route is the none-selected one, and the other two are
# contacts/[contactId].rb and contacts/[contactId]/edit.rb.
#
#   <Adw.Bin id="ContactsContactPane">
#     <Gtk.Stack id="stack">
#       <Gtk.StackPage id="none_selected_page">
#         <Adw.StatusPage slot="child" />
#       </Gtk.StackPage>
#       <Gtk.StackPage id="contact_sheet_page">
#         <Gtk.ScrolledWindow slot="child" id="contact_sheet_view">
#           <Adw.Clamp id="contact_sheet_clamp" />
#         </Gtk.ScrolledWindow>
#       </Gtk.StackPage>
#       <Gtk.StackPage id="contact_editor_page">
#         <Gtk.ScrolledWindow slot="child" id="contact_editor_view">
#           <Adw.Clamp id="contact_editor_clamp">
#             <Gtk.Box id="contact_editor_box" />
#           </Adw.Clamp>
#         </Gtk.ScrolledWindow>
#       </Gtk.StackPage>
#     </Gtk.Stack>
#   </Adw.Bin>

# The list is beside every view, so this route is the content pane with
# nothing selected: Contacts' none-selected-page.
#
# Two patterns, because FileBased.join strips a lone "/": `get "/"` spells
# exactly "/_apps/contacts" and `get "//"` spells "/_apps/contacts/", which is
# what the iframe url ends with. Same reason as app/(tasks)/index.rb.
pane = lambda{render("index")}

get("/", &pane)
get("//", &pane)

__END__

import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Users } from "lucide-react"

export default function Index() {
  return (
    <Empty className="h-full">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Users />
        </EmptyMedia>
        <EmptyTitle>Select a Contact</EmptyTitle>
        <EmptyDescription>Pick someone from the list to see their details.</EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}
