# frozen_string_literal: true

require "date"

require_relative "../../lib/caldav"
require_relative "../../lib/opencloud/dav_identity"

# One process serves every route group, so the base is this directory's rather than the deployment's: app/(calendar) answers under /_apps/calendar. A constant here is this layout's own, because a layout is class_eval'd into each of its group's route files and nothing else.
BASE_PATH = "/_apps/calendar"

# Client.open without a block hands back the resource rather than closing it, so this is one connection pool for the process; ENDPOINT already reads CALDAV_URL.
CALDAV = CalDAV::Client.open

helpers Ratalada::Contrib::Vite::TagHelpers
helpers Ratalada::Contrib::Inertia::Helpers
helpers ::Opencloud::DavIdentity
helpers Opencloud::AppToken::Helpers
helpers Opencloud::FramePolicy::Helpers

template :layout do
  <<~ERB
    <!doctype html>
    <html>
      <head>
        <meta charset=utf-8>
        <meta name=viewport content="width=device-width,initial-scale=1">
        <title>calendar</title>
        <%= vite_client_tag %>
        <%= vite_react_refresh_tag %>
        <%= vite_javascript_tag "application.tsx" %>
      </head>
      <body>
        <script data-page="app" type="application/json"><%= JSON.generate(@page).gsub("/", "\\\\/") %></script>
        <div id="app" data-access-token="<%= Rack::Utils.escape_html(opencloud_app_token) %>" data-access-token-ttl="<%= opencloud_app_token_expires_at %>" data-frame-ancestors="<%= Rack::Utils.escape_html(opencloud_frame_ancestors) %>"></div>
      </body>
    </html>
  ERB
end

# The calendar list is shell -- it is beside every view, as the sidebar -- so
# it is shared rather than rendered by each page.
# Inertia.share registers globally and one process now serves every group, so
# a block that is not this app's returns nothing rather than reaching for
# helpers the app being served does not have.
Inertia.share do
  next {} unless request.path.start_with?(BASE_PATH)

  user = dav_user

  {
    base: BASE_PATH,
    url:  request.path.delete_prefix(BASE_PATH),
    calendars: CALDAV.authenticated(user, dav_password(user)).calendars(user).to_a
  }
end

__END__

export { AppShell as default } from "@/components/calendar/app-shell"
