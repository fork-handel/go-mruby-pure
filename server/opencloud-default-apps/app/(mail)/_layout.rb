# frozen_string_literal: true

# One process serves every route group, so the base is this directory's rather than the deployment's: app/(mail) answers under /_apps/mail. A constant here is this layout's own, because a layout is class_eval'd into each of its group's route files and nothing else.
BASE_PATH = "/_apps/mail"

helpers Ratalada::Contrib::Vite::TagHelpers
helpers Ratalada::Contrib::Inertia::Helpers
helpers Opencloud::AppToken::Helpers
helpers Opencloud::FramePolicy::Helpers

template :layout do
  <<~ERB
    <!doctype html>
    <html>
      <head>
        <meta charset=utf-8>
        <meta name=viewport content="width=device-width,initial-scale=1">
        <title>mail</title>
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

# Inertia.share registers globally and one process now serves every group, so
# a block that is not this app's returns nothing rather than reaching for
# helpers the app being served does not have.
Inertia.share do
  next {} unless request.path.start_with?(BASE_PATH)

  {
    base: BASE_PATH,
    url:  request.path.delete_prefix(BASE_PATH),
  }
end

__END__

export { AppShell as default } from "@/components/mail/app-shell"
