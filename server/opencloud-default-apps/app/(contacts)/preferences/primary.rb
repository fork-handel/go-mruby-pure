# frozen_string_literal: true

# /_apps/contacts/preferences/primary — Set Default Address Book [action]
#
# Contacts: src/contacts-accounts-list.vala, src/contacts-settings.vala
#
# Writes which address book new contacts land in.
#
# Affordance: the AddressbookRow for that book in the "Primary Address Book" group
# (src/contacts-accounts-list.vala), reached from preferences.rb or setup.rb. The row's
# activatable widget is its checkmark, so activating the row sets the
# Gtk.SingleSelection, the checkmark moves to it, and PreferencesWindow's
# notify["selected-store"] handler fires. There is no OK button: selecting IS the write.
#
# Write path upstream — Store.set_primary_address_book (src/contacts-store.vala) makes
# two writes, not one: E.SourceRegistry.set_default_address_book for the store's e-source,
# and the "primary-store" string in the org.freedesktop.folks GSettings, as
# "eds:<store id>". Both are Evolution Data Server / folks state that the inventory drops,
# so here it is a single server-side write of which collection is the default — the same
# value setup/done.rb writes on first run.
#
# After: nothing navigates. The dialog stays open with the checkmark moved. New contacts
# then land in that book (the editor writes to aggregator.primary_store), and
# App.check_primary_address_book's "Primary address book not found" alert — the one whose
# default response is "Go To _Preferences" — stops firing once a default exists.
