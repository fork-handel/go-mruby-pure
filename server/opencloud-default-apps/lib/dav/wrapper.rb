# frozen_string_literal: true

require "async/rest/wrapper/generic"
require "protocol/http/body/buffered"
require "rexml/document"

module DAV
  # The collection half of either protocol: a multistatus, which is where
  # hrefs, etags and inline card or calendar data arrive.
  class Wrapper < Async::REST::Wrapper::Generic
    APPLICATION_XML = "application/xml"

    XML_SUFFIX = "xml"

    CHARSET = "application/xml; charset=utf-8"

    class Parser < ::Protocol::HTTP::Body::Wrapper
      def join
        document = ::REXML::Document.new(super)

        ::REXML::XPath.match(document, "//*[local-name()='response']").map do |response|
          {
            href: self.text_of(response, "href"),
            properties: self.properties_of(response),
          }
        end
      end

      def properties_of(response)
        ::REXML::XPath.match(response, ".//*[local-name()='prop']/*").to_h do |property|
          [property.name.to_sym, self.value_of(property)]
        end
      end

      def value_of(property)
        children = property.elements.to_a

        if children.empty?
          property.text.to_s
        else
          children.map(&:name)
        end
      end

      def text_of(element, name)
        ::REXML::XPath.first(element, "./*[local-name()='" + name + "']")&.text.to_s
      end
    end

    def response_for(resource, request) = resource.call(request)

    def prepare_request(request, payload)
      request.headers["accept"] ||= APPLICATION_XML

      if payload
        request.headers["content-type"] = CHARSET
        request.body = ::Protocol::HTTP::Body::Buffered.new([payload.to_s])
      end
    end

    def parser_for(response)
      content_type = response.headers["content-type"]

      if content_type&.include?(XML_SUFFIX)
        Parser
      end
    end
  end
end
