# frozen_string_literal: true

# /_apps/contacts/sort — List Contacts By [action]
#
# Contacts: data/ui/contacts-main-window.blp (primary_menu_popover), src/contacts-main-window.vala (sort_on_changed),
# src/contacts-settings.vala, src/contacts-individual-sorter.vala
#
# Writes the sort key, first name or surname, which is a GSetting upstream and so server state
# here.
#
# AFFORDANCE. `primary_menu_popover`'s first section, labelled "List Contacts By:", on the list
# pane's `left_header` `primary_menu_button` ("Main Menu", open-menu-symbolic). Two radio items,
# both `action: "win.sort-on"`, distinguished by `target:` — "_First Name" → 'firstname',
# "_Surname" → 'surname'. The action is stateful (`{ "sort-on", null, "s", "'surname'",
# sort_on_changed }`), so the popover shows which one is live; MainWindow's constructor
# overrides that declared default with the real one, `settings.sort_on_surname? "surname" :
# "firstname"`. `primary_menu_button` is only visible in UiState.NORMAL and SHOWING.
#
# WHAT IT DOES. `sort_on_changed` reads the string out of the variant, writes
# `settings.sort_on_surname = (sort_key == "surname")` — the GSettings boolean key
# `sort-on-surname` under `org.gnome.Contacts` — then `action.set_state (new_state)` so the menu
# follows. Nothing else happens here: IndividualSorter is listening on
# `settings.changed["sort-on-surname"]` and re-emits `Gtk.SorterChange.DIFFERENT`, which is what
# actually reorders the list.
#
# THE ORDER IT PRODUCES (contacts-individual-sorter.vala, so the list route has to match it):
# favourites before non-favourites always; then `display_name` when sorting on first name, or
# `structured_name.family_name` (falling back to `display_name` when there is none) when sorting
# on surname, compared with `collate`; then `id` as a total-order tie-break.
#
# NO TOAST. A settings write, not an Operation.
#
# IN THE URL. The sort key, because the menu item's GVariant `target:` was the whole input:
# 'firstname' or 'surname', rejected otherwise. It is persisted server-side (the GSetting's
# stand-in) rather than kept per-request, so the list route reads it back rather than carrying
# it.
