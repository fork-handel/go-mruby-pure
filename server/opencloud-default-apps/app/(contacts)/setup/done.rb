# frozen_string_literal: true

# /_apps/contacts/setup/done — Complete Setup [action]
#
# Contacts: src/contacts-setup-window.vala
#
# Stores the chosen address book and sends the user to the list.
#
# Affordance: setup_done_button, the suggested-action "_Done" in the setup window's
# header bar (data/ui/contacts-setup-window.blp), tooltip "Complete setup". It starts
# insensitive and is made sensitive only once AccountsList has a selected store, so
# submitting with nothing chosen is not reachable. The other way out of the window is
# setup_quit_button ("_Quit", action app.quit, tooltip "Cancel Setup And Quit"), which
# writes nothing — so an abandoned setup runs again next time.
#
# Write path upstream — the button emits SetupWindow.setup_done with the selected store
# and run_setup in src/contacts-app.vala handles it: Store.set_primary_address_book for
# the chosen book (the same pair of Evolution Data Server / folks writes
# preferences/primary.rb makes, and the same single default-collection write here), then
# Settings.did_initial_setup = true — the "did-initial-setup" boolean in
# src/org.gnome.Contacts.gschema.xml.
#
# After: the setup window is destroyed and the main window is created in its place, so
# this redirects to the contact list. The flag has to persist rather than live in the
# session, because App.activate reads it on every later start to choose between
# create_window and run_setup — it is the only thing standing between a returning user
# and the welcome page.
