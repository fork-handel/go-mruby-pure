# frozen_string_literal: true

# /_apps/contacts/preferences — Address Books [modal]
#
# Contacts: data/ui/contacts-preferences-window.blp, src/contacts-preferences-window.vala,
# src/contacts-accounts-list.vala
#
# The address books this account can write to, and which one is the default for new contacts.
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
# data/ui/contacts-preferences-window.blp
#
#   <Adw.PreferencesDialog id="ContactsPreferencesWindow">
#     <Adw.PreferencesPage id="address_books_page" />
#   </Adw.PreferencesDialog>
#
# That is the whole Blueprint: one empty page. Everything inside it is appended in the
# Vala constructor, so the two trees below are the actual content of this dialog.
#
# src/contacts-preferences-window.vala — what the constructor adds to address_books_page
#
#   <Adw.PreferencesPage id="address_books_page">
#     <AccountsList>
#       <Gtk.Button>
#         <Adw.ButtonContent slot="child" />
#       </Gtk.Button>
#     </AccountsList>
#   </Adw.PreferencesPage>
#
# The group is titled "Primary Address Book" and described "New contacts will be added to
# the selected address book. You are able to view and edit contacts from other address
# books." The button is a pill labelled "_Online Accounts" with an external-link icon,
# appended into the same group, after the rows.
#
# src/contacts-accounts-list.vala — AccountsList, and the row it builds per address book
#
#   <Adw.PreferencesGroup id="AccountsList">
#     <AddressbookRow />
#     ...
#   </Adw.PreferencesGroup>
#
#   <Adw.ActionRow id="AddressbookRow">
#     <Gtk.Image slot="prefix" />
#     <Gtk.Image slot="suffix" />
#   </Adw.ActionRow>
#
# One AddressbookRow per address book, added and removed by a list model rather than
# written in a template. The prefix image is the provider icon; the suffix image is
# object-select-symbolic and is also the row's activatable widget, so the row IS the
# radio — activating it moves the selection, and the checkmark is visible on exactly the
# selected one (Gtk.SingleSelection with autoselect off, so "none selected" is a state).
#
# Evolution Data Server / GNOME Online Accounts, and what survives dropping them:
#
# - the model is a Gtk.FilterListModel over Store.address_books filtered to
#   store.type_id == "eds", so upstream this group only ever lists Evolution address
#   books. The rows themselves survive: here they come from the backend's collections.
# - a row's title is Utils.format_persona_store_name, which special-cases the store id
#   "system-address-book" as "Local Address Book" and otherwise looks the name up in the
#   e-source registry; its subtitle is the parent e-source's display_name (the account the
#   book belongs to). Title, subtitle and checkmark survive as collection name, account
#   name and default marker.
# - the prefix icon is Contacts.get_icon_for_goa_account for the parent source's GOA
#   account_id, falling back to the app icon when the store is the system address book or
#   has no GOA extension. The GOA provider icon does not survive; a generic one does.
# - the "_Online Accounts" button is a DBus Activate against org.gnome.Settings
#   ("launch-panel", "online-accounts"), i.e. it opens a desktop Settings panel. There is
#   nothing for it to open here, so it drops.
