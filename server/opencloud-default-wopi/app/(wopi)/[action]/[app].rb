# frozen_string_literal: true

# <mount>/[action]/[app] — the action URLs discovery advertises
#
# [MS-WOPI] section 3.1.5.1.1.2.3.3. The host navigates a browser here with `WOPISrc` in the
# query string and `access_token` in the POST body, and this is the only moment either is
# handed over. So the POST spends them -- CheckFileInfo, then GetFile -- and redirects to a
# session id, which is all the browser ever holds.
#
# The redirect is also what makes the frame reloadable: a POST the user cannot repeat is a
# frame that breaks on refresh, and the host will not re-navigate for one.

post "/" do
  unless ACTIONS.include?(params["action"])
    halt(404)
  end

  wopi_src = params["WOPISrc"].to_s

  if wopi_src.empty?
    halt(400, "WOPISrc is required")
  end

  if access_token.empty?
    halt(401, "access_token is required")
  end

  # The lock is taken here, at open, and held for the session -- coolwsd's LockContext, not a
  # lock around each save. A file left unlocked between saves is a file a second editor can
  # take, which is the thing the lock exists to prevent.
  entry = Wopi::App::Sessions.open(
    action: params["action"],
    wopi_src: wopi_src,
    access_token: access_token,
    writing: WRITING.include?(params["action"]),
    proof_key: Wopi::App::Key.current
  )

  # The host would not tell us about the file, so there is nothing to open. CheckFileInfo is the
  # first call any WOPI client makes, and its failure is the only honest place to stop.
  if entry.nil?
    halt(403, "the host refused CheckFileInfo for this token")
  end

  # An action that writes, on a file this token may not write, is refused here rather than
  # failing later at PutFile with the user's changes already made.
  if WRITING.include?(entry.session.action) && !entry.session.editable?
    Wopi::App::Sessions.close(entry.id)
    halt(403, "this token cannot write #{entry.session.info.base_file_name}")
  end

  # Nothing in the catalogue opens it, or it is an `.xml` that is neither a process nor a
  # decision -- which the extension could not have told us and the contents just did.
  if entry.kind.nil?
    Wopi::App::Sessions.close(entry.id)
    halt(415, "#{entry.session.info.base_file_name} is not a BPMN, DMN or form file")
  end

  redirect("#{BASE_PATH}/sessions/#{entry.id}", 303)
end

# A GET on an action URL is not the protocol -- a host POSTs, so the token can be in the body --
# but browsers and humans will try it, and a bare 404 is a confusing thing to debug.
get "/" do
  unless ACTIONS.include?(params["action"])
    halt(404)
  end

  halt(405, "a WOPI host POSTs to an action URL, with access_token in the body")
end
