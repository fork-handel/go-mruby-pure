# frozen_string_literal: true

require "digest"

module Models
  module Matrix
    # The 32 bytes every pickle in these tables uses.
    module Crypto
      module_function

      def pickle_key
        @pickle_key ||= Digest::SHA256.hexdigest(ENV.fetch("MATRIX_ENCRYPTION_KEY"))[0, 32]
      end
    end
  end
end
