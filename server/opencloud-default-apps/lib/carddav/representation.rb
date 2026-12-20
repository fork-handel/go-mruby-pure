# frozen_string_literal: true

require "async/rest/representation"

require_relative "../dav"
require_relative "error"
require_relative "wrapper"

module CardDAV
  class Representation < Async::REST::Representation[VCard]
    def deconstruct_keys(_keys)
      case value
      in Hash => value
        value
      else
        {}
      end
    end

    def deconstruct
      case value
      in Array => value
        value
      else
        []
      end
    end

    def cacheable?
      cache_control = metadata["cache-control"]

      if cache_control
        !cache_control.no_store?
      else
        true
      end
    end

    def etag = metadata["etag"]
  end

end
