# frozen_string_literal: true

require_relative "crypto"

module Models
  module Matrix
    class MegolmOutboundSession < ActiveRecord::Base
      self.table_name = "matrix_megolm_outbound_sessions"

      DEFAULT_ROTATION_MSGS = 100
      DEFAULT_ROTATION_MS   = 7 * 24 * 60 * 60 * 1000

      validates :room_id, presence: true, uniqueness: true
      validates :session_id, :pickle, presence: true

      def session
        @session ||= Async::Matrix::E2EE::GroupSession.from_pickle(
          pickle, Crypto.pickle_key
        )
      end

      def save_session!
        update!(
          pickle:        session.pickle(Crypto.pickle_key),
          message_count: message_count + 1
        )
      end

      def expired?(rotation_msgs: DEFAULT_ROTATION_MSGS, rotation_ms: DEFAULT_ROTATION_MS)
        message_count >= rotation_msgs ||
          started_at <= Time.now - (rotation_ms / 1000.0)
      end

      def shared_with?(matrix_user_id, device_id)
        Array(shared_with[matrix_user_id]).include?(device_id)
      end

      def record_shared!(targets)
        merged = shared_with.to_h.dup
        targets.each do |matrix_user_id, device_ids|
          merged[matrix_user_id] = (Array(merged[matrix_user_id]) | Array(device_ids))
        end
        update!(shared_with: merged)
      end

      def self.rotate!(room_id:)
        group = Async::Matrix::E2EE::GroupSession.new

        find_or_initialize_by(room_id: room_id).update!(
          session_id:    group.session_id,
          pickle:        group.pickle(Crypto.pickle_key),
          message_count: 0,
          started_at:    Time.now,
          shared_with:   {}
        )
      end
    end
  end
end
