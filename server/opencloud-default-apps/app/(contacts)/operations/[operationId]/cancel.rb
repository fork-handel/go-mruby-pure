# frozen_string_literal: true

# /_apps/contacts/operations/:operationId/cancel — Cancel Operation [action]
#
# Contacts: src/contacts-main-window.vala (cancel_operation_action), src/contacts-operation-list.vala
#
# Stops a deferred delete before its timer runs out, from the toast's explicit "_Cancel"
# button. Dismissing the toast does NOT cancel it -- the timer expires and the delete goes
# through. Delete is the only thing in the app that is ever cancellable.
#
# AFFORDANCE. The "_Cancel" button on an Adw.Toast in the window's `toast_overlay`. Like undo it
# has no menu item and no shortcut: `{ "cancel-operation", cancel_operation_action, "s" }` is
# reached only through `add_toast_for_operation (op, "win.cancel-operation", _("_Cancel"))`,
# with `toast.action_target = op.uuid`. Exactly ONE place raises it: `delete_contacts`, shared
# by `win.delete-marked-contacts` (`select/delete.rb`) and `win.delete-contact` (the `delete`
# verb on `contacts/[contactId].rb`). Nothing else in the app is cancellable, because nothing
# else is queued — every other operation goes through `operations.execute` with a null
# cancellable and a zero timeout, which is an `Idle.add`.
#
# WHAT A QUEUED OPERATION IS. `OperationList.execute_with_timeout` adds an OpEntry, schedules
# the continuation with `Timeout.add_seconds (timeout, …)` and yields; the delete passes
# `toast.timeout`, the Adw.Toast's own dismissal timeout (5 seconds by default), so the entry
# sits in the array un-run for exactly as long as the toast is on screen. The rows are already
# gone from the list by then — `delete_contacts` put the individuals into `store.manual_filter`
# before queueing — so the window looks like the delete already happened.
#
# WHAT CANCEL DOES. `cancel_operation (uuid)` finds the entry and bails with a warning if there
# is none, if it is already `finished`, or if it is already cancelled; otherwise it calls
# `entry.cancellable.cancel ()`. That does two things. The window's own `cancelled` handler
# takes every individual back OUT of `store.manual_filter`, so the rows reappear. And when the
# timeout finally fires, `execute_operation_now` sees `is_cancelled ()` and throws
# `IOError.CANCELLED` instead of running `execute` — so `persona.store.remove_persona` is never
# called and nothing was ever deleted. Note the order: the restore happens immediately on the
# cancel, the abort happens later when the timer would have fired.
#
# NOT UNDO. A cancelled entry is also permanently un-undoable: `undo_operation` refuses an entry
# that `is_cancelled ()` or is not `finished`. And dismissing the toast without pressing the
# button does NOT cancel anything upstream — the timer runs out and the delete goes through.
#
# IN THE URL. The operation id, which GTK carried as the toast's `action_target` GVariant.
