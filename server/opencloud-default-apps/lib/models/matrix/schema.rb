# frozen_string_literal: true

module Models
  module Matrix
    module Schema
      MODELS_DIR = __dir__

      MODELS = %w[
        crypto
        kv
        credential
        device_state
        event
        megolm_inbound_session
        megolm_outbound_session
        olm_session
        room_member
        room
        room_state
        account_data
        receipt
        timeline_chunk
        timeline_entry
        thread_summary
        thread_subscription
        device
        user_identity
        tracked_user
        send_queue
        send_queue_dependent
        olm_hash
        key_request
        room_crypto_settings
        withheld_key
        room_key_bundle
        secrets_inbox
        global_profile
        verification_flow
        member_display_name
        media
      ].freeze

      def self.drop!
        connection = ActiveRecord::Base.connection

        connection.tables.grep(/\Amatrix_/).tap do |tables|
          tables.each{|table| connection.drop_table(table, force: :cascade)}
        end
      end
    end
  end
end

Models::Matrix::Schema::MODELS.each{require_relative(_1)}
