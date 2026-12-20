# frozen_string_literal: true

# <mount>/sessions/[sessionId] — the modeler
#
# The editor itself, on a file an action URL already opened. The whole document goes down with
# the page rather than being fetched after it: a diagram is kilobytes, the server had to read
# it anyway to know which editor it gets, and a second round trip would only buy a flash of
# empty canvas.
#
# This route is also the heartbeat. The page polls it with `only: ['lease']`, which re-acquires
# the host's lock and sends back nothing else -- Inertia's partial reload, so the diagram is
# not re-sent every fifteen minutes for the sake of one boolean.

get "/" do
  entry = session_entry

  render("sessions/[sessionId]", document: document(entry), lease: lease(entry))
end

# Closing is a write, because releasing the host's lock is one. The editor sends it on unload,
# so a file closed deliberately is unlocked at once rather than waiting out the host's lease.
delete "/" do
  Wopi::App::Sessions.close(params["sessionId"])

  status(204)
end

__END__

export { default } from "@/components/modeler/modeler-page"
