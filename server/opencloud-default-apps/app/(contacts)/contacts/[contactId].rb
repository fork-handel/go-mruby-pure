# frozen_string_literal: true

# /_apps/contacts/contacts/:contactId — Contact
#
# Contacts: src/contacts-contact-sheet.vala, src/contacts-contact-sheet-row.vala,
# data/ui/contacts-contact-sheet-row.blp, data/ui/contacts-main-window.blp (contact_hamburger_menu_popover),
# src/contacts-link-suggestion-grid.vala
#
# The sheet: every non-empty chunk as a row, grouped per persona, with the favourite / QR /
# export / delete menu. PATCH is mark-favorite and unmark-favorite, DELETE is
# win.delete-contact.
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
# data/ui/contacts-contact-pane.blp — the "contact-sheet-page" stack page the sheet lives on
#
#   <Gtk.StackPage id="contact_sheet_page">
#     <Gtk.ScrolledWindow slot="child" id="contact_sheet_view">
#       <Adw.Clamp id="contact_sheet_clamp">
#         <ContactSheet />
#       </Adw.Clamp>
#     </Gtk.ScrolledWindow>
#   </Gtk.StackPage>
#
# src/contacts-contact-sheet.vala (built in Vala, no Blueprint)
#
#   <ContactSheet>
#     <Gtk.Box id="header" />
#     <Gtk.Label />
#     <ContactSheetGroup />
#   </ContactSheet>
#
# One vertical box: the header first, then one <ContactSheetGroup> per non-empty chunk in
# ChunkSorter order (avatar, full-name, email-addresses, phone-numbers, im-addresses, roles,
# urls, nickname, birthday, postal-addresses, notes), with a bare <Gtk.Label> inserted
# wherever the persona changes between two chunks.
#
# src/contacts-contact-sheet.vala — create_header
#
#   <Gtk.Box id="header">
#     <Avatar />
#     <Gtk.Label />
#   </Gtk.Box>
#
# src/contacts-contact-sheet.vala — create_persona_store_label
#
#   <Gtk.Label />
#
# src/contacts-avatar.vala (built in Vala, no Blueprint)
#
#   <Avatar>
#     <Adw.Avatar slot="child" />
#   </Avatar>
#
# src/contacts-contact-sheet.vala — ContactSheetGroup
#
#   <ContactSheetGroup>
#     <ContactSheetRow />
#   </ContactSheetGroup>
#
# ContactSheetGroup is an Adw.PreferencesGroup labelled with the chunk's display name
# ("Email addresses", "Phone numbers", "Roles", "URLs", "Nickname", "Birthday", "Postal
# addresses", "Notes"); the .single_row variant is the same group with exactly one row.
#
# data/ui/contacts-contact-sheet-row.blp
#
#   <Adw.PreferencesRow id="ContactsContactSheetRow">
#     <Gtk.Box slot="child" id="header">
#       <Gtk.Box id="prefixes" />
#       <Gtk.Image id="image" />
#       <Gtk.Box id="title_box">
#         <Gtk.Label id="title" />
#         <Gtk.Label id="subtitle" />
#       </Gtk.Box>
#       <Gtk.Box id="suffixes" />
#     </Gtk.Box>
#   </Adw.PreferencesRow>
#
# The row is the whole vocabulary of the sheet: a chunk icon, a wrapping selectable title, an
# optional subtitle, and buttons appended into "suffixes" by add_button. The trees below are
# that row filled per chunk kind, from create_widget_for_* in contacts-contact-sheet.vala.
#
# src/contacts-contact-sheet.vala — create_widget_for_emails
#
#   <ContactSheetGroup>
#     <ContactSheetRow>
#       <Gtk.Image />
#       <Gtk.Label id="title" />
#       <Gtk.Label id="subtitle" />
#       <Gtk.Button />
#     </ContactSheetRow>
#   </ContactSheetGroup>
#
# One row per non-empty EmailAddress: raw_address as title, the address type's display name
# as subtitle, and a "mail-send-symbolic" suffix button that launches the mailto: URI.
#
# src/contacts-contact-sheet.vala — create_widget_for_phone_nrs
#
#   <ContactSheetGroup>
#     <ContactSheetRow>
#       <Gtk.Image />
#       <Gtk.Label id="title" />
#       <Gtk.Label id="subtitle" />
#     </ContactSheetRow>
#   </ContactSheetGroup>
#
# One row per non-empty Phone: raw_number as title (forced LTR), phone type as subtitle, no
# suffix button.
#
# src/contacts-contact-sheet.vala — create_widget_for_im_addresses
#
#   (nothing)
#
# The im-addresses branch is #if 0'd out upstream and returns null, so a contact's IM
# addresses render nothing in the sheet. The chunk, its icon and its editor rows still exist.
#
# src/contacts-contact-sheet.vala — create_widget_for_roles
#
#   <ContactSheetGroup>
#     <ContactSheetRow>
#       <Gtk.Image />
#       <Gtk.Label id="title" />
#     </ContactSheetRow>
#   </ContactSheetGroup>
#
# One row per non-empty OrgRole, role.to_string () as title, no subtitle.
#
# src/contacts-contact-sheet.vala — create_widget_for_urls
#
#   <ContactSheetGroup>
#     <ContactSheetRow>
#       <Gtk.Image />
#       <Gtk.Label id="title" />
#       <Gtk.Button />
#     </ContactSheetRow>
#   </ContactSheetGroup>
#
# One row per non-empty Url: raw_url as title, no subtitle, and an "external-link" suffix
# button that opens the absolute URL.
#
# src/contacts-contact-sheet.vala — create_widget_for_nickname
#
#   <ContactSheetGroup>
#     <ContactSheetRow>
#       <Gtk.Image />
#       <Gtk.Label id="title" />
#     </ContactSheetRow>
#   </ContactSheetGroup>
#
# src/contacts-contact-sheet.vala — create_widget_for_birthday
#
#   <ContactSheetGroup>
#     <ContactSheetRow>
#       <Gtk.Image />
#       <Gtk.Label id="title" />
#       <Gtk.Label id="subtitle" />
#     </ContactSheetRow>
#   </ContactSheetGroup>
#
# Single row: the localised date as title, and the subtitle only on the day itself ("Their
# birthday is today! 🎉").
#
# src/contacts-contact-sheet.vala — create_widget_for_postal_addresses
#
#   <ContactSheetGroup>
#     <ContactSheetRow>
#       <Gtk.Image />
#       <Gtk.Label id="title" />
#       <Gtk.Label id="subtitle" />
#       <Gtk.Button />
#     </ContactSheetRow>
#   </ContactSheetGroup>
#
# One row per non-empty Address: the address joined by newlines as title, address type as
# subtitle, and a "map" suffix button -- present only when a "maps:" URI handler exists, so
# on the web it is unconditional.
#
# src/contacts-contact-sheet.vala — create_widget_for_notes
#
#   <ContactSheetGroup>
#     <ContactSheetRow>
#       <Gtk.Image />
#       <Gtk.Label id="title" />
#     </ContactSheetRow>
#   </ContactSheetGroup>
#
# One row per non-empty Note, the note text as title.
#
# data/ui/contacts-main-window.blp — right_header, the contact_sheet_buttons group
#
#   <Adw.HeaderBar id="right_header">
#     <Gtk.Box slot="end" id="contact_sheet_buttons">
#       <Gtk.Button id="edit_contact_button" />
#       <Gtk.MenuButton slot="end" id="contact_hamburger_menu_button" />
#     </Gtk.Box>
#   </Adw.HeaderBar>
#
# data/ui/contacts-main-window.blp — contact_hamburger_menu_popover
#
#   <menu id="contact_hamburger_menu_popover">
#     <section>
#       <item />
#       <item />
#       <item />
#       <item />
#     </section>
#     <section>
#       <item />
#     </section>
#   </menu>
#
# First section: "Mark as Favorite" (win.mark-favorite) and "Unmark as Favorite"
# (win.unmark-favorite), each hidden-when action-disabled so exactly one shows; "Share as QR
# Code" (win.show-contact-qr-code); "Export" (win.export-selected-contact). Second section:
# "Delete Contact" (win.delete-contact).
#
# data/ui/contacts-link-suggestion-grid.blp
#
#   <Gtk.Box id="ContactsLinkSuggestionGrid">
#     <Adw.Bin id="avatar_bin">
#       <Avatar />
#     </Adw.Bin>
#     <Gtk.Box>
#       <Gtk.Label id="description_label" />
#       <Gtk.Label id="extra_info_label" />
#     </Gtk.Box>
#     <Gtk.Button id="accept_button" />
#     <Gtk.Button id="reject_button" />
#   </Gtk.Box>
#
# ContactPane.add_suggestion adds this as the bottom bar of the pane's Adw.ToolbarView when
# the aggregator reports a HIGH potential match that the store still allows suggesting, so it
# is a bar under the sheet, not a dialog. description_label is "Is this the same person as %s
# from %s?" (or without the store when the match has no main persona), extra_info_label is
# the match's first email, else url, else phone, else postal address. accept_button is "Link
# Contacts" -> contacts/[contactId]/link, reject_button is a flat circular
# "window-close-symbolic" -> contacts/[contactId]/link/dismiss.

# The sheet: every chunk the card carries, one group per kind, in the order
# ChunkSorter puts them. The avatar is inlined here because it is one card's
# photo rather than a list of them.
get "/" do
  user = dav_user
  card = CARDDAV.authenticated(user, dav_password(user)).address_book(user).card(params["contactId"])

  unless card
    halt(404)
  end

  render("contacts/[contactId]", contact: card.to_h)
end

# win.mark-favorite and win.unmark-favorite, which are a category on the card
# rather than a field of its own.
patch "/" do
  user = dav_user
  card = CARDDAV.authenticated(user, dav_password(user)).address_book(user).card(params["contactId"])

  card.update(card.favorited(params["favorite"].to_s == "true"))

  status(303)
  headers("location" => request.referer || "#{BASE_PATH}/contacts/#{params["contactId"]}")
  ""
end

# win.delete-contact. Upstream this is deferred behind a cancel toast rather
# than confirmed; the deferral is not built, so the row goes now.
delete "/" do
  user = dav_user
  CARDDAV.authenticated(user, dav_password(user)).address_book(user).card(params["contactId"]).delete

  status(303)
  headers("location" => BASE_PATH)
  ""
end

__END__

export { ContactSheet as default } from "@/components/contacts/contact-sheet"
