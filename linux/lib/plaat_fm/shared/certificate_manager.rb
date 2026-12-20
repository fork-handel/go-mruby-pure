#!/usr/bin/env ruby
#
# certificate_manager.rb
# Copyright (C) 2026 nathan <nathan@elitedesk>
#
# Distributed under terms of the MIT license.
#

require "tmpdir"
require "uri"

require "gio2"
require "oo7"
require_relative "../shared"

require_relative "g_signal"
require_relative "log"
require_relative "../../../core_ext/kernel"

module PlaatFm
  module Shared
    class CertificateManager < GLib::Object
      extend GSignal

      g_signal "untrusted", param_types: [String, Gio::TlsCertificate, Integer]
      g_signal "trusted", param_types: [String]
      g_signal "rejected", param_types: [String]

      define_method("signal_do_untrusted") { |_host, _certificate, _errors| }
      define_method("signal_do_trusted") { |_host| }
      define_method("signal_do_rejected") { |_host| }

      SCHEMA = "fm.plaat.app.certificate"

      def initialize
        super()

        @session = {}
      end

      def trusted?(certificate, uri)
        host = URI.parse(uri.to_s).host.to_s
        pem = certificate.certificate_pem

        if @session[host] == pem
          true
        else
          # Compare every stored certificate for the host: an older duplicate must not hide the one that matches.
          keyring.search({ "xdg:schema" => SCHEMA, "host" => host }).any? do |item|
            item.unlock
            item.secret == pem
          rescue StandardError
            false
          end
        end
      end

      def trust(certificate, uri, permanent: false)
        host = URI.parse(uri.to_s).host.to_s
        @ca_file = nil

        if permanent
          keyring.delete({ "xdg:schema" => SCHEMA, "host" => host })
          keyring.create("Trusted certificate for #{host}", { "xdg:schema" => SCHEMA, "host" => host }, certificate.certificate_pem, true)
        else
          @session[host] = certificate.certificate_pem
        end

        signal_emit("trusted", host)
      end

      # Says the person refused this host, so whatever was waiting can stop.
      # @parameter uri [String] the server that was refused.
      # @returns [void]
      def reject(uri)
        signal_emit("rejected", URI.parse(uri.to_s).host.to_s)
      end

      def forget(uri)
        host = URI.parse(uri.to_s).host.to_s
        @ca_file = nil
        @session.delete(host)
        keyring.delete({ "xdg:schema" => SCHEMA, "host" => host })
      end

      def certificate_for(uri)
        host = URI.parse(uri.to_s).host.to_s
        pem = @session[host]

        unless pem
          pem = keyring.search({ "xdg:schema" => SCHEMA, "host" => host }).first.tap do |item|
            item&.unlock
          end&.secret
        end

        if pem.to_s.empty?
          nil
        else
          Gio::TlsCertificate.new(pem.to_s, -1)
        end
      rescue StandardError => e
        Log.warning("Failed to read the trusted certificate of #{uri}: #{e.class}: #{e.message}")
        nil
      end

      # Reads the host's certificate before anything speaks to it, because librest reports a refusal without handing back the certificate it refused.
      # @parameter uri [String] the server about to be spoken to.
      # @returns [Boolean] whether the certificate is trusted; emits `untrusted` when it is not.
      def ensure(uri)
        certificate, errors = peer_certificate(uri)

        if certificate.nil? || trusted?(certificate, uri)
          true
        else
          signal_emit("untrusted", URI.parse(uri.to_s).host.to_s, certificate, errors)
          trusted?(certificate, uri)
        end
      end

      def peer_certificate(uri)
        endpoint = URI.parse(uri.to_s)
        certificate = nil
        errors = 0

        client = Gio::SocketClient.new.tap do |client|
          client.tls = true
          client.signal_connect("event") do |_client, _event, _connectable, connection|
            if connection.is_a?(Gio::TlsClientConnection)
              connection.signal_connect("accept-certificate") do |_connection, peer, flags|
                certificate = peer
                errors = flags.to_i
                trusted?(peer, uri)
              end
            end
          end
        end

        begin
          client.connect_to_host(endpoint.host.to_s, endpoint.port || 443, nil)&.close
        rescue StandardError => e
          Log.info(_("Could not read the certificate of %{host}: %{reason}") % { host: endpoint.host, reason: e.message })
        end

        [certificate, errors]
      end

      # Every certificate trusted here, as the one bundle librest reads.
      # @returns [String] the path of the bundle.
      def ca_file
        @ca_file ||= File.join(Dir.tmpdir, "plaat.fm-trusted-#{Process.uid}.pem").tap do |path|
          stored = keyring.search({ "xdg:schema" => SCHEMA }).map { |item| item.unlock; item.secret }
          system_cas = system_ca_paths.filter_map do |ca_path|
            if File.file?(ca_path)
              File.read(ca_path)
            end
          rescue StandardError
            nil
          end
          File.write(path, (system_cas + stored + @session.values).compact.join("\n"))
        end
      end

      private

        def system_ca_paths
          [
            ENV["SSL_CERT_FILE"],
            ENV["NIX_SSL_CERT_FILE"],
            "/etc/ssl/certs/ca-certificates.crt",
            "/etc/pki/tls/certs/ca-bundle.crt",
            "/etc/ssl/ca-bundle.pem",
            "/etc/pki/tls/cacert.pem",
            "/etc/ssl/certs/ca-bundle.crt",
          ].compact.uniq
        end

      private

        def keyring = Oo7::Keyring.new.tap(&:unlock)
    end
  end
end
