# frozen_string_literal: true

# /_apps/contacts/about — About Contacts [modal]
#
# Contacts: src/contacts-app.vala (show_about)
#
# Version, credits and links, all static.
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
# src/contacts-app.vala (show_about) — no Blueprint exists for this one
#
#   <Adw.AboutDialog />
#
# That is the entire tree. Adw.AboutDialog takes no children: its layout, and its
# "What's New" / "Details" / "Credits" / "Legal" subpages, belong to libadwaita, and the
# app only fills in fields. So the thing to rebuild is not a widget arrangement but this
# set of values, laid out the way GNOME's about dialog lays them out — icon and name,
# then version, then links, then credits behind a disclosure.
#
# The fields show_about sets:
#
#   application_name     Environment.get_application_name () — "Contacts"
#   application_icon     Config.APP_ID
#   developer_name       "The GNOME Project"
#   version              Config.PACKAGE_VERSION
#   website              https://apps.gnome.org/Contacts
#   issue_url            https://gitlab.gnome.org/GNOME/gnome-contacts/-/issues/
#   developers           Alexander Larsson, Erick Pérez Castellanos,
#                        Niels De Graef, Julian Sparber
#   designers            Allan Day
#   translator_credits   the translated "translator-credits" string
#   copyright            "© 2011 Red Hat, Inc." / "© 2011-2020 The Contacts Developers"
#   license_type         Gtk.License.GPL_2_0
#
# Everything else Adw.AboutDialog can show is left unset upstream and so is absent here:
# comments, release_notes, support_url, debug_info, documenters, artists. The two
# reachable links are website and issue_url; the licence is rendered by libadwaita from
# license_type rather than from licence text the app supplies.
#
# Reached from "_About Contacts" in primary_menu_popover
# (data/ui/contacts-main-window.blp), action app.about, with no accelerator. Nothing on
# this surface touches address books, so Evolution Data Server does not enter into it —
# the one thing that does change in the port is that version and app id come from the
# deployment rather than from Config.
