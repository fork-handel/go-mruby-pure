# frozen_string_literal: true

# /_apps/contacts/contacts/:contactId/link — Link Contacts [action]
#
# Contacts: src/contacts-link-suggestion-grid.vala, data/ui/contacts-link-suggestion-grid.blp,
# src/contacts-link-operation.vala
#
# Accepts the suggestion that this contact and another are the same person.
#
# ── Affordance and write path ──────────────────────────────────────────────
#
# No view: the only thing that reaches this is the accept_button of the
# LinkSuggestionGrid, labelled "Link Contacts", in the bar
# ContactPane.add_suggestion hangs under the sheet (its tree lives in
# contacts/[contactId].rb). The button has no GAction -- it emits
# LinkSuggestionGrid.suggestion_accepted, the pane builds a LinkOperation over
# [this individual, the suggested one] and re-emits it as
# ContactPane.contacts_linked.
#
# Write path: LinkOperation (src/contacts-link-operation.vala) collects every
# persona of both individuals and calls aggregator.link_personas, so the two
# contacts become one individual with both personas -- which is what the
# sheet's per-persona store labels and unlink are about. It records the
# original per-individual persona sets, so it is reversable: undo unlinks the
# merged individual and relinks each original set.
#
# MainWindow.contact_pane_contacts_linked_cb runs it through the operation
# list and calls add_toast_for_operation, so an undo toast follows: the
# description "Linked %d contact(s)" with an "_Undo" button bound to
# win.undo-operation on the operation's uuid -- here sonner plus
# operations/[operationId]/undo.rb. The suggestion bar is removed either way.
