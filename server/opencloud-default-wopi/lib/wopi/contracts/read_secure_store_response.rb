# frozen_string_literal: true

# Vendored from ratalada's examples/wopi-client, which generates it from [MS-WOPI] section 3.3.5.1.17.
# Do not edit here: change it there and copy the file across.

require "dry-schema"

module Wopi
  module Contracts
    # Validates a ReadSecureStoreResponse body as it arrives, before it reaches a struct.
    #
    # Keys are the spec's own PascalCase names rather than the structs' Ruby
    # ones, so a failure names the field the way the other implementation
    # does. Dry::Schema.JSON coerces the string keys off the wire onto them.
    ReadSecureStoreResponse = Dry::Schema.JSON do
      config.validate_keys = false

      required(:"UserName").value(:str?)
      required(:"Password").value(:str?)
      optional(:"IsWindowsCredentials").value(:bool?)
      optional(:"IsGroup").value(:bool?)
    end
  end
end
