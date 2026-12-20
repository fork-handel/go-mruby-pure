# frozen_string_literal: true

# /_apps/contacts/help — Help [action]
#
# Contacts: src/contacts-app.vala (show_help)
#
# Opens the user documentation; a redirect rather than a page.
#
# Affordance: "_Help" in primary_menu_popover (data/ui/contacts-main-window.blp), action
# app.help, plus F1 — create_actions in src/contacts-app.vala binds that accelerator, and
# the shortcuts dialog lists the item as "Help" by action-name rather than by key.
#
# No write path: show_help launches a Gtk.UriLauncher on "help:gnome-help/contacts", the
# yelp URI for the GNOME user documentation, and logs a warning if the launch fails.
# Nothing of ours changes, so this is a redirect to the documentation URL; the only
# decision it carries is whether that opens in this tab or a new one.
