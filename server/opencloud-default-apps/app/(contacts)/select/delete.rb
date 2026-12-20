# frozen_string_literal: true

# /_apps/contacts/select/delete — Delete Selected Contacts [action]
#
# Contacts: src/contacts-main-window.vala (delete_marked_contacts), src/contacts-delete-operation.vala
#
# Deletes the marked contacts and reports it with an undo toast; no confirm dialog upstream.
#
# AFFORDANCE. `delete_button`, labelled "_Delete" with the `destructive-action` style, at the
# right end of the `actions_bar` Revealer, revealed only in UiState.SELECTING; plus the global
# `<Control>Delete` Shortcut in the window's ShortcutController. Enabled when the marked
# selection is non-empty (`n_selected > 0`). `delete_marked_contacts` also re-checks the state
# and returns unless it is SELECTING.
#
# WHAT IT DOES, in order. `delete_marked_contacts` copies the marked bitset and hands it to
# `delete_contacts`, which is shared with `win.delete-contact` (the single-contact path on
# `contacts/[contactId].rb`): resolve the bitset against `store.individuals`; unselect
# `selected` and `marked`; add every individual to `store.manual_filter` so the rows disappear
# immediately; clear the contact pane; UiState.NORMAL. Then `DeleteOperation (individuals)`,
# whose `execute` walks every persona of every individual and calls
# `persona.store.remove_persona`.
#
# IT IS NOT UNDOABLE, SO IT IS DELAYED INSTEAD. DeleteOperation.reversable is false. The window
# makes a Cancellable whose `cancelled` handler takes the individuals back out of
# `manual_filter` (they reappear in the list), raises the toast first, and runs
# `operations.execute_with_timeout (op, toast.timeout, cancellable)` — the Adw.Toast's own
# timeout, 5 seconds by default, is the grace period. On success the individuals are likewise
# removed from `manual_filter`, now because they are really gone.
#
# TOAST. `add_toast_for_operation (op, "win.cancel-operation", _("_Cancel"))` — description
# "Deleting %d contact(s)", button "_Cancel", target the uuid. So the toast button here is
# `operations/[operationId]/cancel.rb`, NOT undo: there is no undo for a delete, only a window
# in which it has not happened yet.
#
# IN THE URL. The marked selection as contact ids (the `marked` bitset upstream; the action
# takes no parameter). Empty is the disabled-button case.
