# frozen_string_literal: true

require "console"
require "openssl"

module Wopi
  module App
    # This client's proof key, of section 3.1.5.1.1.2.2.5.
    #
    # The public half is published in the discovery document and the private half signs every
    # request back to the host, so the host can tell a request really came from the client it
    # advertised. A host caches that document: a key generated per boot invalidates the cache on
    # every restart and every signature the host checks in the meantime fails, so a deployment
    # mounts one and keeps it.
    module Key
      # A PEM, or a path to one. The deployment passes the path, because a private key in an
      # environment variable is readable from anything that can list the process.
      SOURCE = ENV["WOPI_PROOF_KEY"].to_s

      # @returns [OpenSSL::PKey::RSA] the key, read once.
      def self.current
        @current ||= load
      end

      # @returns [OpenSSL::PKey::RSA] the configured key, or a fresh one.
      def self.load
        if SOURCE.empty?
          generated
        else
          OpenSSL::PKey::RSA.new(File.file?(SOURCE) ? File.read(SOURCE) : SOURCE)
        end
      end

      # @returns [OpenSSL::PKey::RSA] a key for this boot only.
      def self.generated
        Console.warn(self, "no WOPI_PROOF_KEY: generating one for this boot",
          consequence: "hosts caching the discovery document will reject our signatures after a restart")

        OpenSSL::PKey::RSA.new(2048)
      end
    end
  end
end
