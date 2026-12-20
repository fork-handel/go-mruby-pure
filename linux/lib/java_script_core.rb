# frozen_string_literal: true

require "webkit-gtk"

module JavaScriptCore
  class Loader < GObjectIntrospection::Loader
  end

  Loader.new(self).load("JavaScriptCore")
end
