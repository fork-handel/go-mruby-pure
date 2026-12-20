# frozen_string_literal: true

# /_apps/contacts/search — Search Contacts [api]
#
# Contacts: src/contacts-shell-search-provider.vala
#
# Matches a query against name and address fields and answers with name, id and avatar: what the
# shell search provider answered over DBus.
#
# AFFORDANCE. Not a widget at all: `org.gnome.Shell.SearchProvider2` on DBus, implemented by a
# SEPARATE PROCESS (`Contacts.SearchProviderApp`, application id `<APP_ID>.SearchProvider`, a
# service with a 10s inactivity timeout) which runs its own `IndividualAggregator` and never
# opens a window. GNOME Shell calls `GetInitialResultSet (terms)` as the user types in the
# Overview, `GetSubsearchResultSet (previous_results, new_terms)` when the query grows (upstream
# just forwards it to GetInitialResultSet, ignoring the previous results), then `GetResultMetas
# (ids)` for the rows it wants to draw. `ActivateResult (id, …)` spawns `gnome-contacts -i <id>`
# and `LaunchSearch (terms, …)` spawns `gnome-contacts --search <terms>` — here those two are
# plain links, `contacts/:contactId` and `search?q=`, not part of this route.
#
# SO THIS ROUTE IS THE TWO-CALL SHAPE COLLAPSED INTO ONE: given `?q=`, answer with the matching
# contacts AND their metas, since there is no reason to make the caller round-trip for ids.
#
# WHAT IT MATCHES ON. `new SimpleQuery ("", Query.MATCH_FIELDS_NAMES +
# Query.MATCH_FIELDS_ADDRESSES)` — the same field set App.construct builds for the in-window
# filter, so shell search and the search entry agree. That is alias, full-name, nickname,
# structured-name (names) plus email-addresses, im-addresses, phone-numbers, postal-addresses,
# urls, web-service-addresses (addresses). The terms array is joined with a single space into
# `query_string`.
#
# WHAT IT RETURNS PER RESULT. `get_metas` builds one dict per id with exactly four keys:
#   id           the individual's id
#   name         `individual.display_name`
#   icon         the serialized avatar GIcon, or a serialized ThemedIcon
#                "avatar-default-symbolic" when there is none — here, the URL of
#                `contacts/[contactId]/avatar+api.rb`, plus a flag for the fallback
#   description  the FIRST email address, then " / ", then the FIRST phone number; whichever of
#                the two is missing or empty is dropped, and an empty string if both are
# An id that no longer resolves (`look_up_individual` throws, or returns null) is skipped
# silently rather than reported.
#
# HOW IT RANKS. Not in gnome-contacts: `do_search` builds a `Folks.SearchView (aggregator,
# query)` and emits `search_view.individuals` in iteration order, and that set is documented as
# sorted by match strength with the best match first. The strength comes from
# `SimpleQuery.is_match`, which is a boolean AND over the query tokens — every token must match
# somewhere — scored per token as 3 for an exact token match, 2 for a prefix match (or an exact
# match on a transliterated alternate), 1 for a prefix match on a transliterated alternate, then
# multiplied by a per-field weight: full-name and nickname and the given/family name components
# x10 (additional names x5), email-addresses x4, postal-addresses x3, im-addresses and plain
# strings x2, roles and groups x1, phone numbers scored by normalized comparison. All tokens are
# looked for inside one field before moving to the next.
#
# NOT THE SAME CODE AS `search.rb`. The in-window search runs `QueryFilter` over the sorted
# list: it keeps anything whose `is_match` strength is strictly greater than `min_strength` (0
# by default) and then lets `IndividualSorter` decide the order, so the window shows matches in
# favourite-then-name order and the shell shows them in strength order. Both are kept.
#
# IN THE URL. The query string, which upstream arrived as the DBus `terms` array (and which the
# window held in `filter_entry`, with a 500ms `search-delay`).
