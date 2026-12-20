# frozen_string_literal: true

# /_apps/contacts/select/link — Link Selected Contacts Together [action]
#
# Contacts: src/contacts-main-window.vala (link_marked_contacts), src/contacts-link-operation.vala
#
# Links the marked contacts into one individual and reports it with an undo toast.
#
# AFFORDANCE. `link_button`, labelled "_Link" with tooltip "Link Selected Contacts Together", in
# the `actions_bar` Revealer at the bottom of the list pane. The bar is revealed only in
# UiState.SELECTING, and `on_marked_contacts_changed` enables the action only when the marked
# selection holds MORE THAN ONE contact (`n_selected > 1`) — export and delete settle for
# `> 0`. No shortcut, no menu item.
#
# WHAT IT DOES, in order (`link_marked_contacts`): copy the marked bitset and resolve it to a
# list of Individuals; unselect both the `selected` and `marked` selections; add every one of
# those individuals to `store.manual_filter` so they vanish from the list before the aggregator
# catches up; clear the contact pane; drop back to UiState.NORMAL. Only then is
# `LinkOperation (store, list)` built and handed to `operations.execute` (no cancellable, no
# timeout — it runs on the next idle). Its `execute` flattens every persona of every individual
# into one set and calls `aggregator.link_personas`, then flips `reversable` to true.
#
# TOAST. `add_toast_for_operation (operation, "win.undo-operation", _("_Undo"))` — description
# "Linked %d contact(s)", button "_Undo", `action_target` the operation's uuid. That button is
# `operations/[operationId]/undo.rb` here. Note the toast is raised AFTER execute begins, and
# LinkOperation is not reversable until execute finishes, so an undo pressed mid-flight is
# refused by OperationList.
#
# IN THE URL. The marked selection, as contact ids — GTK held it in the ContactSelectionModel's
# `marked` bitset and the action took no parameter at all. Fewer than two ids is the
# disabled-button case and so a 400, not a no-op.
