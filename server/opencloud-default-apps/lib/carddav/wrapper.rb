# frozen_string_literal: true

require "async/rest/wrapper/generic"
require "protocol/http/body/buffered"
require "vcard"

module CardDAV
  # The card itself: text/vcard in, text/vcard out.
  class VCard < Async::REST::Wrapper::Generic
    TEXT_VCARD = "text/vcard"

    VCARD_SUFFIX = "vcard"

    CHARSET = "text/vcard; charset=utf-8"

    class Parser < ::Protocol::HTTP::Body::Wrapper
      def join
        ::Vcard::Vcard.decode(super).first
      end
    end

    def response_for(resource, request) = resource.call(request)

    def prepare_request(request, payload)
      request.headers["accept"] ||= TEXT_VCARD

      if payload
        request.headers["content-type"] = CHARSET
        request.body = ::Protocol::HTTP::Body::Buffered.new([payload.to_s])
      end
    end

    def parser_for(response)
      content_type = response.headers["content-type"]

      if content_type&.include?(VCARD_SUFFIX)
        Parser
      end
    end
  end

end
