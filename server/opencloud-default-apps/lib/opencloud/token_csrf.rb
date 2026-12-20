# frozen_string_literal: true

module Opencloud
  # Runs the XSRF guard only for a request the app token did not authenticate.
  #
  # Collabora's reasoning for the same decision, from its Origin check
  # (wsd/ClientRequestDispatcher.cpp): the access token "is the actual
  # authentication credential, and the Origin check (anti-XSRF defence) has
  # nothing left to defend. WOPI auth uses no implicit browser credential (the
  # access_token rides in the query string, not cookies), so an attacker either
  # has the token (and could use curl) or does not". The same comment keeps the
  # check for /cool/adminws, "whose cookie-based JWT auth really does need the
  # Origin check" -- the defence belongs to ambient credentials, and ours is not
  # one: it arrives in X-Opencloud-App-Token, or in the url for the document
  # request that seeds it.
  #
  # It is also the only thing that can work in a frame. The guard compares a
  # header against an XSRF-TOKEN cookie, and a cookie for this host does not
  # cross into a frame embedded by another site, so there is nothing there to
  # match and every write fails with 403.
  class TokenCsrf
    def initialize(app, guard)
      @app = app
      @guarded = guard.new(app)
    end

    def call(env)
      env[AppToken::ENV_SIGNED].to_s.empty? ? @guarded.call(env) : @app.call(env)
    end
  end
end
