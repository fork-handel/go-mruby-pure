require "gettext"

module Kernel
  def _(msg)
    GetText._(msg)
  end
end