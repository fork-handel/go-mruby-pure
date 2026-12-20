# frozen_string_literal: true

# /_apps/contacts/contacts/:contactId/unlink — Unlink Contact [action]
#
# Contacts: src/contacts-main-window.vala (unlink_contact), src/contacts-unlink-operation.vala
#
# Splits a linked contact back into one contact per persona, with an undo toast.
#
# ── Affordance and write path ──────────────────────────────────────────────
#
# No view, and upstream currently has no affordance either: win.unlink-contact
# is registered in MainWindow's action entries and update_actions enables it
# when the selected individual has more than one persona, but no menu item,
# button or shortcut in data/ui references it -- it is reachable only from a
# GAction activation (gapplication / a debugger). The place it belongs is the
# contact hamburger menu, next to "Delete Contact".
#
# Write path: MainWindow.unlink_contact unselects everything, drops the window
# back to UiState.NORMAL, and runs an UnlinkOperation
# (src/contacts-unlink-operation.vala) over the selected individual: it saves
# that individual's persona set and calls aggregator.unlink_individual, which
# splits it back into one contact per persona. Undo relinks the saved set.
#
# An undo toast follows: add_toast_for_operation with the description
# "Unlinking contacts" and an "_Undo" button bound to win.undo-operation on
# the operation's uuid -- here sonner plus operations/[operationId]/undo.rb.
