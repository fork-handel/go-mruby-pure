# frozen_string_literal: true

require "async/rest/wrapper/generic"
require "icalendar"
require "protocol/http/body/buffered"

module CalDAV
  # The object itself: text/calendar in, text/calendar out.
  class ICalendar < Async::REST::Wrapper::Generic
    TEXT_CALENDAR = "text/calendar"

    CALENDAR_SUFFIX = "calendar"

    CHARSET = "text/calendar; charset=utf-8"

    class Parser < ::Protocol::HTTP::Body::Wrapper
      def join
        ::Icalendar::Calendar.parse(super).first
      end
    end

    def response_for(resource, request) = resource.call(request)

    def prepare_request(request, payload)
      request.headers["accept"] ||= TEXT_CALENDAR

      if payload
        request.headers["content-type"] = CHARSET
        request.body = ::Protocol::HTTP::Body::Buffered.new([payload.to_s])
      end
    end

    def parser_for(response)
      content_type = response.headers["content-type"]

      if content_type&.include?(CALENDAR_SUFFIX)
        Parser
      end
    end
  end
end
