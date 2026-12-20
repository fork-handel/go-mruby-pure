# frozen_string_literal: true

# /_apps/contacts/contacts/:contactId/link/dismiss — Dismiss Suggestion [action]
#
# Contacts: src/contacts-link-suggestion-grid.vala, data/ui/contacts-link-suggestion-grid.blp
#
# Hides the link suggestion for this contact without linking.
#
# ── Affordance and write path ──────────────────────────────────────────────
#
# No view: the reject_button of the LinkSuggestionGrid, a flat circular
# "window-close-symbolic" with no label, beside "Link Contacts" in the bar
# under the sheet (tree in contacts/[contactId].rb). No GAction either -- it
# emits LinkSuggestionGrid.suggestion_rejected.
#
# Write path: ContactPane calls Store.add_no_suggest_link (individual, other),
# which records the two personas' uids in the dont_suggest_link multimap and
# writes the dont-suggest db, then drops the suggestion bar. Nothing about
# either contact changes; only the suggestion is suppressed, permanently and
# for that pair only. Store.suggest_link_to consults it before suggesting
# again.
#
# NO undo toast and no Operation: upstream marks this /* TODO: Add undo */, so
# dismissing is silent and final. Keep it that way rather than inventing one.
