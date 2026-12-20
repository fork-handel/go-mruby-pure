# frozen_string_literal: true

# /_apps/contacts/setup — Contacts Setup
#
# Contacts: data/ui/contacts-setup-window.blp, src/contacts-setup-window.vala
#
# First run, when no default address book has been chosen: a welcome page wrapping the same
# address-book list.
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
# data/ui/contacts-setup-window.blp
#
#   <Adw.ApplicationWindow id="ContactsSetupWindow">
#     <Adw.ToolbarView>
#       <Gtk.HeaderBar slot="top">
#         <Gtk.Button id="setup_quit_button" />
#         <Gtk.Button slot="end" id="setup_done_button" />
#       </Gtk.HeaderBar>
#       <Adw.StatusPage slot="content">
#         <Adw.Clamp slot="child" id="clamp" />
#       </Adw.StatusPage>
#     </Adw.ToolbarView>
#   </Adw.ApplicationWindow>
#
# A window, not a dialog: this is what the app presents instead of the main window on
# first run, which is why it carries its own header bar and its own way out. The header
# shows no title buttons; setup_quit_button is "_Quit" (action app.quit, tooltip "Cancel
# Setup And Quit") and setup_done_button is the suggested-action "_Done", insensitive
# until an address book is selected. The StatusPage is titled "Welcome" and described
# "Please select your main address book: this is where new contacts will be added. If you
# keep your contacts in an online account, you can add them using the online accounts
# settings." The clamp is empty in the Blueprint.
#
# src/contacts-setup-window.vala — what fills the clamp
#
#   <Adw.Clamp id="clamp">
#     <AccountsList slot="child" />
#   </Adw.Clamp>
#
# src/contacts-accounts-list.vala — the same AccountsList preferences.rb uses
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
# Same widget, different dressing: here nothing sets the group's title or description
# (the StatusPage carries the copy) and no "_Online Accounts" button is appended — that
# one is preferences-only. The selection drives setup_done_button's sensitivity rather
# than writing anything, so unlike preferences.rb picking a row here is not yet a write.
#
# Evolution Data Server / GNOME Online Accounts, and what survives dropping them:
#
# - the rows are the eds-filtered Store.address_books model, exactly as in
#   preferences.rb, and survive the same way: collections from the backend, with the GOA
#   provider icon dropped and the name / account / checkmark kept.
# - src/contacts-setup-window.vala arms a 5-second timeout that logs "No address books
#   were found on the system. Are you sure evolution-data-server is running?" when the
#   list is still empty. The watchdog is EDS-specific and drops; the empty list it is
#   watching for is still a state this page has to render, since a user with no writable
#   address book cannot finish setup.
