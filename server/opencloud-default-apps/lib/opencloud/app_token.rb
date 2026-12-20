# frozen_string_literal: true

require "console"
require "base64"
require "json"
require "openssl"
require "rack/utils"
require "uri"

module Opencloud
  module AppToken
    PARAM = "access_token"

    HEADER = "HTTP_X_OPENCLOUD_APP_TOKEN"

    ENV_KEY = "opencloud.app_token"

    ENV_SIGNED = "opencloud.app_token.signed"

    ENV_EXPIRES = "opencloud.app_token.expires_at"

    Unauthorized = Class.new(StandardError)

    module Helpers
      def opencloud_access_token = env[ENV_KEY].to_s

      def opencloud_app_token = env[ENV_SIGNED].to_s

      def opencloud_app_token_expires_at = env[ENV_EXPIRES].to_i
    end

    Context = Struct.new(:access_token, :expires_at, keyword_init: true)

    class << self
      def secret = ENV.fetch("APP_TOKEN_SECRET", "")

      def verify(token, secret: self.secret)
        if secret.empty?
          raise Unauthorized, "no secret configured"
        end

        header_b64, payload_b64, signature_b64 = token.to_s.split(".")
        unless header_b64 && payload_b64 && signature_b64
          raise Unauthorized, "malformed token"
        end

        header = JSON.parse(decode64(header_b64))
        unless header["alg"] == "HS256"
          raise Unauthorized, "unexpected signing method: #{header["alg"]}"
        end

        expected = OpenSSL::HMAC.digest("SHA256", secret, "#{header_b64}.#{payload_b64}")
        unless secure_equal(expected, decode64(signature_b64))
          raise Unauthorized, "bad signature"
        end

        JSON.parse(decode64(payload_b64))
      rescue JSON::ParserError, ArgumentError => error
        raise Unauthorized, error.message
      end

      def context(token, secret: self.secret)
        claims = verify(token, secret: secret)

        expires_at = claims["exp"].to_i
        if expires_at.positive? && Time.now.to_i >= expires_at
          raise Unauthorized, "expired"
        end

        inner = claims.dig("WopiContext", "AccessToken").to_s
        if inner.empty?
          raise Unauthorized, "no access token in claims"
        end

        Context.new(access_token: decrypt(inner, secret), expires_at: expires_at)
      end

      def decrypt(message, secret = self.secret)
        raw = Base64.urlsafe_decode64(message)
        if raw.bytesize < 16
          raise Unauthorized, "ciphertext block size is too short"
        end

        cipher = OpenSSL::Cipher.new(cipher_name(key_padding(secret)))
        cipher.decrypt
        cipher.key = key_padding(secret)
        cipher.iv = raw.byteslice(0, 16)
        cipher.update(raw.byteslice(16..)) + cipher.final
      rescue ArgumentError, OpenSSL::Cipher::CipherError => error
        raise Unauthorized, error.message
      end

      def encrypt(plain, secret = self.secret)
        key = key_padding(secret)
        cipher = OpenSSL::Cipher.new(cipher_name(key))
        cipher.encrypt
        cipher.key = key
        iv = cipher.random_iv
        Base64.urlsafe_encode64(iv + cipher.update(plain) + cipher.final)
      end

      private

      def cipher_name(key) = "aes-#{key.bytesize * 8}-cfb"

      def key_padding(secret)
        key = secret.to_s.b
        case key.bytesize
        when 0...16 then key + ("\0" * (16 - key.bytesize))
        when 16 then key
        when 17...24 then key + ("\0" * (24 - key.bytesize))
        when 24 then key
        when 25...32 then key + ("\0" * (32 - key.bytesize))
        when 32 then key
        else key.byteslice(0, 32)
        end
      end

      def decode64(segment) = Base64.urlsafe_decode64(segment)

      def secure_equal(left, right)
        if left.bytesize == right.bytesize
          OpenSSL.fixed_length_secure_compare(left, right)
        else
          false
        end
      end
    end

    class Middleware
      # An app's extension config: the layout the host draws for it, with no
      # user data in it. The host fetches it at boot, before any frame exists
      # and so before any token has been minted -- which is the point, since
      # that is what stops the app's menus and panes being blank until it
      # loads.
      PUBLIC = %r{\A/_apps/[\w-]+/config\z}

      def initialize(app)
        @app = app
      end

      def call(env)
        if PUBLIC.match?(env["PATH_INFO"].to_s)
          return @app.call(env)
        end

        signed = header_token(env) || query_token(env)

        if signed.nil?
          raise Unauthorized, "no token"
        end

        context = AppToken.context(signed)

        Console.info(self, "authenticating", path: env["PATH_INFO"],
          from: header_token(env) ? "header" : "url", token: signed.length,
          expires_at: context.expires_at)

        if context.expires_at.positive? && Time.now.to_i >= context.expires_at
          raise Unauthorized, "expired"
        end

        env[ENV_KEY] = context.access_token
        env[ENV_SIGNED] = signed
        env[ENV_EXPIRES] = context.expires_at

        status, headers, body = @app.call(env)

        [status, carry(status, headers, signed), body]
      rescue Unauthorized => error
        Console.warn(self, "refused", path: env["PATH_INFO"], reason: error.message)
        [401, {"content-type" => "application/json", "cache-control" => "no-store"},
         [JSON.generate(error: error.message)]]
      end

      private

      def header_token(env)
        value = env[HEADER].to_s
        value.empty? ? nil : value
      end

      def carry(status, headers, signed)
        unless (300..399).cover?(status)
          return headers
        end

        key = headers.keys.find { |name| name.downcase == "location" }
        location = headers[key].to_s

        unless location.start_with?("/")
          return headers
        end

        uri = URI.parse(location)
        query = ::Rack::Utils.parse_query(uri.query.to_s)

        if query.key?(PARAM)
          return headers
        end

        uri.query = ::Rack::Utils.build_query(query.merge(PARAM => signed))
        headers.merge(key => uri.to_s)
      rescue URI::InvalidURIError
        headers
      end

      def query_token(env)
        value = ::Rack::Utils.parse_query(env["QUERY_STRING"].to_s)[PARAM].to_s
        value.empty? ? nil : value
      end
    end
  end
end
