# frozen_string_literal: true

# /_apps/contacts/shortcuts — Keyboard Shortcuts [modal]
#
# Contacts: data/ui/contacts-shortcuts-dialog.blp
#
# The accelerator list, grouped: the window's ShortcutController plus the app-level accels.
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
# data/ui/contacts-shortcuts-dialog.blp
#
#   <Adw.ShortcutsDialog id="shortcuts_dialog">
#     <Adw.ShortcutsSection>
#       <Adw.ShortcutsItem />
#       <Adw.ShortcutsItem />
#       <Adw.ShortcutsItem />
#       <Adw.ShortcutsItem />
#       <Adw.ShortcutsItem />
#       <Adw.ShortcutsItem />
#       <Adw.ShortcutsItem />
#     </Adw.ShortcutsSection>
#     <Adw.ShortcutsSection>
#       <Adw.ShortcutsItem />
#       <Adw.ShortcutsItem />
#     </Adw.ShortcutsSection>
#   </Adw.ShortcutsDialog>
#
# Not a template the app instantiates: libadwaita picks shortcuts-dialog.ui up off the
# application's resource base path (data/contacts.gresource.xml aliases the file to
# exactly that name) and installs the app.shortcuts action that opens it. Which is why
# create_actions in src/contacts-app.vala registers no accelerator for app.shortcuts.
#
# The item list IS the content of this route, so it is spelled out rather than reduced to
# names. Every title carries the "shortcut window" translation context. An item gives
# either a literal accelerator or an action-name, and an action-name's accelerator comes
# from set_accels_for_action in src/contacts-app.vala:
#
#   "Overview"
#     Help                                  F1                 app.help
#     Open menu                             F10
#     Show preferences                      <Primary>comma     app.show-preferences
#     Create a new contact                  <Primary>n
#     Search contacts                       <Ctrl>f
#     Shortcut list                         (none registered)  app.shortcuts
#     Quit                                  <Primary>q         app.quit
#
#   "Editing or creating a contact"
#     Save current changes to contact       <Control>Return
#     Cancel current changes for contact    Escape
#
# F10 is not bound anywhere in the app: it is what GTK gives the primary menu button for
# free (menu_button in data/ui/contacts-main-window.blp sets primary: true). Writing the
# F10 row therefore means binding a key the browser does not hand us for nothing.
#
# Where the accelerators actually live, and one the dialog does not list — the window's
# ShortcutController (data/ui/contacts-main-window.blp, scope: global) binds:
#
#     <Control>n        win.new-contact
#     <Control>f        win.focus-search
#     Escape            win.cancel
#     <Control>Return   win.edit-contact-save
#     <Control>Delete   win.delete-marked-contacts
#
# The first four are the literal-accelerator items above, restated by hand — which is why
# they are spelled "<Primary>n" and "<Ctrl>f" in one file and "<Control>n" and
# "<Control>f" in the other. The fifth, <Control>Delete for deleting the marked contacts,
# is bound but absent from the dialog. The scaffolded prose above ("the window's
# ShortcutController plus the app-level accels") is therefore not quite the truth: it is
# the app-level accels plus four of the controller's five bindings. Porting the binding
# without the row is parity; adding the row is not.
#
# Nothing here touches address books, so Evolution Data Server does not enter into it.
