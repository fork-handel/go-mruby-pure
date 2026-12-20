# frozen_string_literal: true

# <mount>/hosting/discovery — what this client opens, and where [api]
#
# [MS-WOPI] section 3.1.5.1. A host fetches this once, caches it, and uses it to decide which of
# its files this client can open and where to send a browser for each. OpenCloud's app provider
# reads it at startup and turns it into the `/app/list` its own clients ask -- so a file type
# missing here is a file type the user is never offered the modeler for.
#
# Unauthenticated, and has to be: it is fetched before any user exists, server to server.

get("/") do
  content_type("text/xml")
  # Cached by the host, so a long max-age would be the host's problem to invalidate and not
  # ours. It re-reads on its own schedule; we just promise not to be stale in a cache between.
  headers("cache-control" => "no-store")

  Wopi::Discovery::Document.to_xml(
    Wopi::App::DiscoveryBuilder.build(
      origin: origin,
      zones: ZONES,
      proof_key: Wopi::App::Key.current
    )
  )
end
