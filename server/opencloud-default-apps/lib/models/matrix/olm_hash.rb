# frozen_string_literal: true

module Models
  module Matrix
    class OlmHash < ActiveRecord::Base
      self.table_name = "matrix_olm_hashes"

      validates :sender_key, :message_hash, presence: true

      def self.record!(sender_key:, message_hash:)
        create!(sender_key: sender_key, message_hash: message_hash)
        true
      rescue ActiveRecord::RecordNotUnique
        false
      end

      def self.seen?(sender_key:, message_hash:)
        where(sender_key: sender_key, message_hash: message_hash).exists?
      end
    end
  end
end
