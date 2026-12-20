#!/usr/bin/env ruby
#
# http.rb
# Copyright (C) 2026 nathan <nathan@elitedesk>
#
# Distributed under terms of the MIT license.
#

require "json"
require "soup3"
require "uri"
require_relative "../core_ext/kernel"

class HTTP
  class Error < StandardError; end
  class TimeoutError < Error; end

  class CertificateError < Error
    attr_reader :host
    attr_reader :certificate
    attr_reader :errors

    def initialize(message, host:, certificate:, errors:)
      super(message)

      @host = host
      @certificate = certificate
      @errors = errors
    end
  end

  USER_AGENT = "plaat-fm"
  TIMEOUT = 30
  POLL_INTERVAL = 0.005

  def initialize
    @tls_database = nil
  end

  def session
    @session ||= Soup::Session.new.tap do |session|
      session.user_agent = USER_AGENT
      session.timeout = TIMEOUT

      if @tls_database
        session.tls_database = @tls_database
      end
    end
  end

  def get(url, **kwargs)
    request = Request.new("GET", url.to_s, **kwargs)
    body = session.send_and_read(request)

    [request.status_code, body.to_s]
  # GI error classes include GLib::ErrorInfo but do not subclass GLib::Error, and Soup reports a refused handshake without handing back the certificate.
  rescue GLib::ErrorInfo => e
    certificate = request.tls_peer_certificate
    unless certificate || e.is_a?(Gio::TlsError)
      raise
    end

    raise CertificateError.new(
      e.message,
      host: URI.parse(url.to_s).host.to_s,
      certificate: certificate,
      errors: request.tls_peer_certificate_errors.to_i
    )
  end

  class Request < Soup::Message

    FORM_CONTENT_TYPE = "application/x-www-form-urlencoded"
    JSON_CONTENT_TYPE = "application/json"

    def initialize(method, url, **kwargs)
      super(method, url)

      headers = kwargs[:headers] || {}
      body = kwargs[:body] || nil
      content_type = kwargs[:content_type] || nil

      headers.each do |key, value|
        request_headers.append(key.to_s, value.to_s)
      end

      if body.is_a?(Hash) && content_type.is_a?(String)
        case content_type
        when JSON_CONTENT_TYPE
          body = GLib::Bytes.new(body.to_json)
          set_request_body_from_bytes(content_type, body)
        when FORM_CONTENT_TYPE
          body = GLib::Bytes.new(URI.encode_www_form(body))
          set_request_body_from_bytes(content_type, body)
        else
          raise _("We don't support content-type of: %{content_type}") % { content_type: content_type }
        end
      end
    end
  end
end
