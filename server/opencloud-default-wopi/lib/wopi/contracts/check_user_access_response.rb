# frozen_string_literal: true

# Vendored from ratalada's examples/wopi-client, which generates it from [MS-WOPI] section 3.3.5.1.4.
# Do not edit here: change it there and copy the file across.

require "dry-schema"

module Wopi
  module Contracts
    # Validates a CheckUserAccessResponse body as it arrives, before it reaches a struct.
    #
    # Keys are the spec's own PascalCase names rather than the structs' Ruby
    # ones, so a failure names the field the way the other implementation
    # does. Dry::Schema.JSON coerces the string keys off the wire onto them.
    CheckUserAccessResponse = Dry::Schema.JSON do
      config.validate_keys = false

      optional(:"CheckUserAccessResponses").value(:array?)
    end
  end
end
