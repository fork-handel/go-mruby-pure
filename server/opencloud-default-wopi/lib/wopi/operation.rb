# frozen_string_literal: true

# Vendored from ratalada's examples/wopi-client, which generates it from [MS-WOPI] section 3.3.5.
# Do not edit here: change it there and copy the file across.

module Wopi
  # One WOPI operation, as [MS-WOPI] section 3.3.5 states it.
  #
  # @attribute name [String] e.g. "Lock".
  # @attribute section [String] the spec section it came from.
  # @attribute verb [String] "GET" or "POST".
  # @attribute path [String] e.g. "/files/<id>", with the spec's placeholders.
  # @attribute override [String, nil] the X-WOPI-Override value, when the
  #   operation is one of the mutating ones multiplexed through POST.
  # @attribute request_headers [Array] its documented request headers.
  # @attribute response_headers [Array] its documented response headers.
  # @attribute status_codes [Hash] code => what the spec says it means.
  Operation = Struct.new(
    :name,
    :section,
    :summary,
    :verb,
    :path,
    :override,
    :request_headers,
    :response_headers,
    :status_codes,
    :request_body,
    :response_body,
    keyword_init: true
  ) do
    # The headers the spec marks Required.
    #
    # @returns [Array] their names.
    def required_headers
      request_headers.select { |header| header.fetch(:required) }.map { |header| header.fetch(:name) }
    end

    # The path with its placeholders filled in.
    #
    # @parameter id [String] the file or folder id.
    # @returns [String] a request path.
    def path_for(id)
      path.gsub("<id>", id.to_s)
    end

    # Whether this operation is reached by the X-WOPI-Override header rather
    # than by its path alone.
    #
    # @returns [Boolean]
    def overridden?
      !override.nil?
    end

    # What the spec says a status code means for this operation.
    #
    # @parameter code [Integer] an HTTP status.
    # @returns [String, nil] its documented meaning.
    def meaning_of(code)
      status_codes[code]
    end

    # Whether the spec documents this status for this operation. A status it
    # does not document is not necessarily wrong, but it is not the protocol.
    #
    # @parameter code [Integer] an HTTP status.
    # @returns [Boolean]
    def documented?(code)
      status_codes.key?(code)
    end
  end
end
