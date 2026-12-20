# frozen_string_literal: true

# Vendored from ratalada's examples/wopi-client, which generates it from [MS-WOPI] sections 3.1.5.1.1.2.2.5 and 5.1.
# Do not edit here: change it there and copy the file across.

require "base64"
require "openssl"

module Wopi
  # The X-WOPI-Proof signature a WOPI client puts on its requests.
  #
  # A client holds an RSA private key and publishes the public half in its
  # discovery document's proof-key element; a server verifies the signature to
  # know a request really came from the client. The signed blob is a fixed
  # concatenation, each part length-prefixed as a big-endian 32-bit count:
  #
  #   access_token, the request URL upper-cased, the timestamp
  #
  # Signing is the client's side of this. The two keys exist so a client can
  # rotate: it signs with the current key, publishes both, and servers accept
  # either until the old one is withdrawn.
  module Proof
    # @parameter parts [Array] the strings to concatenate.
    # @returns [String] each part's byte length, then its bytes.
    def self.blob(*parts)
      parts.map { |part| [part.bytesize].pack("N") + part }.join.b
    end

    # The bytes a proof signature is taken over.
    #
    # @parameter access_token [String] the token the request carries.
    # @parameter url [String] the full request URL.
    # @parameter timestamp [Integer] ticks, as X-WOPI-TimeStamp carries them.
    # @returns [String] the blob to sign.
    def self.expected(access_token:, url:, timestamp:)
      blob(access_token, url.upcase, [timestamp].pack("Q>"))
    end

    # @parameter key [OpenSSL::PKey::RSA] the client's private key.
    # @parameter access_token [String] the token the request carries.
    # @parameter url [String] the full request URL.
    # @parameter timestamp [Integer] ticks, as X-WOPI-TimeStamp carries them.
    # @returns [String] the base64 signature for X-WOPI-Proof.
    def self.sign(key, access_token:, url:, timestamp:)
      signed = key.sign(OpenSSL::Digest.new("SHA256"), expected(access_token: access_token, url: url, timestamp: timestamp))

      Base64.strict_encode64(signed)
    end

    # The public half, as discovery's proof-key element spells it: the modulus
    # and exponent, each base64 of their big-endian bytes.
    #
    # @parameter key [OpenSSL::PKey::RSA] the client's key.
    # @returns [Hash] `modulus:` and `exponent:`.
    def self.public_parts(key)
      {
        modulus: Base64.strict_encode64(key.n.to_s(2)),
        exponent: Base64.strict_encode64(key.e.to_s(2))
      }
    end

    # .NET ticks: 100-nanosecond intervals since 0001-01-01, which is what
    # X-WOPI-TimeStamp carries and what the blob is signed over.
    #
    # @parameter time [Time] when the request is being made.
    # @returns [Integer] the timestamp.
    def self.timestamp(time = Time.now.utc)
      epoch = Time.utc(1, 1, 1)

      ((time - epoch) * 10_000_000).to_i
    end
  end
end
