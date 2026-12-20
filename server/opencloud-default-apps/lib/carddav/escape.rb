# frozen_string_literal: true

require_relative "../dav/escape"

module CardDAV
  def self.escape(value) = DAV.escape(value)
end
