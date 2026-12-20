# frozen_string_literal: true

# Vendored from ratalada's examples/wopi-client, which generates it from [MS-WOPI] section 3.3.5.
# Do not edit here: change it there and copy the file across.

require "json"

require_relative "headers"

module Wopi
  # One WOPI response, read in terms of the operation that asked for it.
  #
  # The protocol carries its outcome in three places at once: the status code,
  # a handful of X-WOPI-* headers, and sometimes a JSON body. A lock mismatch
  # is a 409 *and* an X-WOPI-Lock naming the lock that won, and a client that
  # reads only the status cannot recover. So this keeps all three together and
  # names them the way the operation's section does.
  class Response
    # @attribute operation [Wopi::Operation] what was asked.
    # @attribute status [Integer] the HTTP status.
    # @attribute headers [Hash] response headers, downcased.
    # @attribute body [String] the raw body.
    attr_reader :operation, :status, :headers, :body

    # @parameter operation [Wopi::Operation] the operation called.
    # @parameter status [Integer] the HTTP status.
    # @parameter headers [Hash] the response headers.
    # @parameter body [String] the response body.
    def initialize(operation:, status:, headers:, body:)
      @operation = operation
      @status = status
      @headers = headers.to_h { |name, value| [name.to_s.downcase, value] }
      @body = body
    end

    # @returns [Boolean] whether the server reported success.
    def success?
      status == 200
    end

    # @returns [Boolean] whether the operation failed on a lock.
    def lock_mismatch?
      status == 409
    end

    # The lock the server says is current.
    #
    # Present on a 409 so the client can tell whose lock it collided with. The
    # spec also requires the header on a GetLock of an unlocked file, where it
    # is the empty string — which is why this distinguishes absent from empty.
    #
    # @returns [String, nil] the lock, or nil if the header was absent.
    def lock
      headers[Headers::WOPI_LOCK.downcase]
    end

    # @returns [String, nil] why the lock attempt failed, for logging only.
    def lock_failure_reason
      headers[Headers::WOPI_LOCK_FAILURE_REASON.downcase]
    end

    # @returns [String, nil] the file version, where the operation reports it.
    def item_version
      headers[Headers::WOPI_ITEM_VERSION.downcase]
    end

    # @returns [String] what the operation's section says this status means.
    def meaning
      operation.meaning_of(status) || "undocumented for #{operation.name}"
    end

    # Whether the operation's section documents this status at all.
    #
    # A server answering something else is not necessarily broken, but it is
    # outside the protocol, and a client is better off saying so than guessing.
    #
    # @returns [Boolean]
    def documented?
      operation.documented?(status)
    end

    # @returns [Hash, nil] the body as JSON, if there is one.
    def json
      return nil if body.nil? || body.empty?

      @json ||= JSON.parse(body)
    rescue JSON::ParserError
      nil
    end

    # The body as the struct the operation's section defines for it.
    #
    # @returns [Dry::Struct, nil] the parsed body.
    def parsed
      return nil if operation.response_body.nil? || json.nil?

      Object.const_get(operation.response_body).new(json)
    end

    # @returns [String] a one-line description, for logs and test failures.
    def to_s
      "#{operation.name} -> #{status} (#{meaning})"
    end
  end
end
