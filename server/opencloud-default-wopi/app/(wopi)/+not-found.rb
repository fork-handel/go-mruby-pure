# frozen_string_literal: true

# The route nothing else claimed.
#
# It has to exist: `[action]/[app]` is two segments wide and would otherwise swallow a
# three-segment path, and an unknown action already 404s from inside it.

get "/" do
  halt(404, "no such page")
end
