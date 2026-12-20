# frozen_string_literal: true

# Vendored from ratalada's examples/wopi-client, which generates it from [MS-WOPI] section 7.
# Do not edit here: change it there and copy the file across.

require "dry-struct"
require "dry-types"

module Wopi
  # The types [MS-WOPI] bodies are built from. `bool` and `boolean` both
  # appear in the spec for the same thing, and `long` and `integer` differ
  # only in wire width, so both pairs collapse here.
  module Types
    include Dry.Types()
  end
end
