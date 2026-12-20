# frozen_string_literal: true

require "async/http/internet"
require "json"
require "openssl"

module Opencloud
  # Who the caller is to baikal, which authenticates DAV against its own users
  # table and has no LDAP or OIDC backend.
  #
  # The token an app is opened with is the caller's OIDC bearer, which carries
  # no username; only the reva token OpenCloud's proxy mints does, and nothing
  # here is behind that proxy. So the username is asked for: /api/me goes
  # through the proxy and opencloud-api-next answers with what the reva token
  # named. The password is derived from a secret this app and
  # baikal-users.service both hold, so nothing is handed out or kept in step.
  module DavIdentity
    OPENCLOUD_URL = ENV.fetch("OPENCLOUD_URL", "https://cloud.kremlin.email")

    def dav_user
      name = ENV["DAV_USER"].to_s

      name.empty? ? opencloud_username : name
    end

    def dav_password(user)
      given = ENV["DAV_PASSWORD"].to_s

      return given unless given.empty?

      OpenSSL::HMAC.hexdigest("SHA256", ENV.fetch("DAV_SECRET", ""), user)
    end

    # Kept in the session, because it is the same answer for the life of it.
    def opencloud_username
      known = session[:dav_user].to_s

      return known unless known.empty?

      # One client for one request: this answers once per session, and a pool
      # held for the life of the process would be one per route file.
      internet = Async::HTTP::Internet.new

      begin
        response = internet.get(
          "#{OPENCLOUD_URL}/api/me",
          {"authorization" => "Bearer #{opencloud_access_token}", "accept" => "application/json"},
        )

        name = JSON.parse(response.read.to_s)["username"].to_s
        session[:dav_user] = name unless name.empty?
        name
      ensure
        response&.close
        internet.close
      end
    rescue StandardError => error
      Console.warn(self){error}
      ""
    end
  end
end
