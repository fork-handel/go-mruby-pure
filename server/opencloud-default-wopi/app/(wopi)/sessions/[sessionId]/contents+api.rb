# frozen_string_literal: true

# <mount>/sessions/[sessionId]/contents — read and write the open file [api]
#
# The editor's only way back to the host. The session id stands in for the WOPISrc and the
# access token, which stay on this side, and PutFile goes out under the lock the session has
# held since it opened.
#
# Not an Inertia page: the editor talks to this with `useHttp`, which is Inertia's own helper
# for an endpoint that answers JSON rather than a page object. So the reply is JSON, and a
# refusal uses the status codes that helper understands -- 422 for "your bytes are the
# problem", which it parses into `errors`, and 409 for "someone else holds the lock".

require "json"

get("/") do
  entry = session_entry

  content_type("application/octet-stream")
  headers("cache-control" => "no-store")
  entry.contents
end

put("/") do
  entry = session_entry

  unless entry.writable?
    # The lease says why, and the page already knows: it is told on every heartbeat. This is
    # the race -- a save in flight when the lock was lost.
    halt(409, JSON.generate(saved: false, trouble: entry.trouble))
  end

  # JsonParamsMiddleware has already parsed the body, so the diagram arrives as a parameter
  # rather than as raw bytes: `useHttp` sends JSON, and one envelope for both the file and
  # anything sent beside it is simpler than a second content type.
  contents = params["contents"].to_s

  if contents.empty?
    status(422)
    content_type("application/json")
    halt(JSON.generate(errors: {contents: "There is nothing to save."}))
  end

  answered = Wopi::App::Sessions.save(entry, contents)

  content_type("application/json")
  headers("cache-control" => "no-store")

  if answered.success?
    JSON.generate(saved: true, version: answered.item_version)
  else
    # A 409 is a lock the host gave to someone else, and X-WOPI-Lock names who holds it. The
    # status alone cannot say that, which is why the response carries all three -- and why the
    # editor can tell "locked by another session" from "the host is broken".
    Console.warn(self, "save refused", status: answered.status, meaning: answered.meaning,
      lock: answered.lock, documented: answered.documented?)

    status(answered.lock_mismatch? ? 409 : 502)
    JSON.generate(saved: false, reason: answered.meaning, lock: answered.lock,
      trouble: entry.trouble)
  end
end
