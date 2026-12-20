# frozen_string_literal: true

# A layout is evaluated into every route file below it, and this directory is its own
# Sinatra app, so the inertia stack is set up here rather than around the server.
# One process serves every route group, so the base is this directory's rather than the deployment's: app/(operaton) answers under /_apps/operaton. A constant here is this layout's own, because a layout is class_eval'd into each of its group's route files and nothing else.
BASE_PATH = "/_apps/operaton"

helpers Ratalada::Contrib::Vite::TagHelpers
helpers Ratalada::Contrib::Inertia::Helpers
helpers Opencloud::AppToken::Helpers
helpers Opencloud::FramePolicy::Helpers

# The page shell, rendered once per full page load; every navigation after it is the
# client's, off the page object below.
template :layout do
  <<~ERB
    <!doctype html>
    <html>
      <head>
        <meta charset=utf-8>
        <meta name=viewport content="width=device-width,initial-scale=1">
        <title>operaton</title>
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

# The sidebar needs to know where it is: `base` is what a Link prefixes, `url`
# what marks the active entry.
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

export { AppShell as default } from "@/components/operaton/app-shell"
