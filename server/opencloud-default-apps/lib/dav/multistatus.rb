# frozen_string_literal: true

require "async/rest/representation"

require_relative "error"
require_relative "wrapper"

module DAV
  # PROPFIND and REPORT are not Protocol::HTTP::Methods, so the two verbs a
  # dav client needs are written out in the shape the generated ones have.
  class Multistatus < Async::REST::Representation[Wrapper]
    PROPFIND = "PROPFIND"

    REPORT = "REPORT"

    DEPTH = "depth"

    def self.propfind(resource, payload = nil, depth: "1", &block)
      self.dav(resource, PROPFIND, payload, depth: depth, &block)
    end

    def self.report(resource, payload = nil, depth: "1", &block)
      self.dav(resource, REPORT, payload, depth: depth, &block)
    end

    def self.dav(resource, method, payload, depth:, &block)
      self::WRAPPER.call(resource.with(headers: {DEPTH => depth}), method, payload) do |response|
        unless response.success?
          raise Failure.for(response)
        end

        self.for(resource, response, &block)
      end
    end

    def deconstruct = Array(self.value)

    def responses = Array(self.value)
  end
end
