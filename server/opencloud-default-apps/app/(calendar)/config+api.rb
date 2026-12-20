# frozen_string_literal: true

# /_apps/calendar/config — this app's manifest [api]
#
# An AppManifest: who this app is (`appInfo`) and what it contributes
# (`extensions`). The server knows only the id; the rest is the app's, fetched
# once at boot so its menus and panes exist before the frame has ever been
# opened. Layout travels over HTTP; only events travel over the app channel.

require "json"

get("/") do
  content_type("application/json")
  # Public layout, no user data: readable from the dev host, which is a
  # different origin to the server it fetches this from.
  headers("access-control-allow-origin" => "*")

  JSON.generate(
    appInfo: {
      id: "calendar",
      name: "Calendar",
      icon: "calendar-days"
    },
    extensions: []
  )
end
