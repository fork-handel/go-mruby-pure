# frozen_string_literal: true

# A layout is evaluated into every route file below it, so the inertia stack is set up here
# rather than around the server.

BASE_PATH = MOUNT

# Which of section 6's net zones the discovery document advertises. A deployment behind TLS
# advertises only the https ones; the default covers a host reaching us over either.
ZONES = ENV.fetch("WOPI_ZONES", "external-https,internal-https").split(",")

# This client's own base URL, which every urlsrc is built from. Behind a proxy the request's own
# host is not the public one, so a deployment sets it.
ORIGIN = ENV["WOPI_ORIGIN"].to_s

# The 25 action names section 6's st_wopi-action-values defines. Only these are routed, so the
# app cannot serve an action it is not allowed to advertise; which of them it actually offers,
# and for which extensions, is the catalogue's business.
ACTIONS = Wopi::Discovery::ActionValues::VALUES

# The actions that write, which need a session that may. Section 6 does not mark them, because
# which of its actions edit is the client's own decision -- these are the ones this client
# opens the modeler in rather than the viewer.
WRITING = ["edit", "editnew", "embededit", "formedit", "formsubmit"].freeze

helpers Ratalada::Contrib::Vite::TagHelpers
helpers Ratalada::Contrib::Inertia::Helpers
helpers Opencloud::FramePolicy::Helpers

helpers do
  # @returns [String] this client's base URL, including the mount.
  def origin
    if ORIGIN.empty?
      "#{request.scheme}://#{request.host_with_port}#{MOUNT}"
    else
      ORIGIN.delete_suffix("/")
    end
  end

  # The access token for an action request.
  #
  # Section 3.1.5.1.1.2.3.3 is emphatic that a client MUST accept the token in the POST body
  # rather than the query string, because the token is a credential and query strings end up in
  # logs. Sinatra's `params` covers both and prefers the body.
  def access_token = params["access_token"].to_s

  # The session named by the url, or 404. Nothing else identifies the caller: the id is opaque,
  # unguessable and the only thing the browser was given.
  def session_entry
    Wopi::App::Sessions[params["sessionId"]].tap do |entry|
      if entry.nil?
        halt(404, "no such session")
      end
    end
  end

  # What the page needs to draw one open file.
  #
  # The access token is not in it, and must not be: it opens the user's file on the host, the
  # frame has no use for it, and everything the frame does goes through a session id instead.
  #
  # Sent once, on the full page load. The diagram is the expensive half of this response and
  # nothing re-sends it -- the heartbeat below asks for `lease` alone.
  #
  # @parameter entry [Wopi::App::Sessions::Entry] the open session.
  # @returns [Hash] the props.
  def document(entry)
    {
      id: entry.id,
      kind: entry.kind,
      contents: entry.contents,
      action: entry.session.action,
      editable: entry.session.editable? && WRITING.include?(entry.session.action),
      file: {
        name: entry.session.info.base_file_name,
        size: entry.session.info.size,
        version: entry.session.info.version
      },
      user: entry.session.info.user_friendly_name
    }
  end

  # The lock, and whether the session can still write.
  #
  # `always` rather than a plain value: the page's heartbeat is a partial reload asking for
  # this prop by name, and an always-prop is the one kind that is also sent on a partial reload
  # that did not ask for it -- so any later visit carries the current lease without the editor
  # having to ask twice. Inertia's own errors hash is shared the same way.
  #
  # Re-acquiring the lock is the side effect of reading it, which is what makes the heartbeat
  # one request rather than two.
  #
  # @parameter entry [Wopi::App::Sessions::Entry] the open session.
  # @returns [InertiaRails::AlwaysProp] the lease.
  def lease(entry)
    Inertia.always{Wopi::App::Sessions.heartbeat(entry)}
  end
end

# The page shell, rendered once per full page load; every navigation after it is the client's,
# off the page object below.
template :layout do
  <<~ERB
    <!doctype html>
    <html>
      <head>
        <meta charset=utf-8>
        <meta name=viewport content="width=device-width,initial-scale=1">
        <title>Operaton Modeler</title>
        <%= vite_client_tag %>
        <%= vite_react_refresh_tag %>
        <%= vite_javascript_tag "application.tsx" %>
      </head>
      <body>
        <script data-page="app" type="application/json"><%= JSON.generate(@page).gsub("/", "\\\\/") %></script>
        <div id="app" data-frame-ancestors="<%= Rack::Utils.escape_html(opencloud_frame_ancestors) %>"></div>
      </body>
    </html>
  ERB
end

Inertia.share do
  {
    base: BASE_PATH,
    url: request.path.delete_prefix(BASE_PATH)
  }
end
