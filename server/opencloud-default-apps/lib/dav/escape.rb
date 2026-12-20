# frozen_string_literal: true

require "protocol/url/encoding"

module DAV
  def self.escape(value)
    ::Protocol::URL::Encoding.escape(value.to_s)
  end
end
