# frozen_string_literal: true

require_relative "crypto"

module Models
  module Matrix
    class OlmSession < ActiveRecord::Base
      self.table_name = "matrix_olm_sessions"

      validates :session_id, presence: true, uniqueness: true
      validates :sender_key, :pickle, presence: true

      scope :with_peer, lambda{|sender_key|
        where(sender_key: sender_key).order(Arel.sql("last_used_at DESC NULLS LAST"))
      }

      def session
        @session ||= Async::Matrix::E2EE::Session.from_pickle(
          pickle, Crypto.pickle_key
        )
      end

      def save_session!
        update!(
          pickle:       session.pickle(Crypto.pickle_key),
          last_used_at: Time.now
        )
      end

      def self.persist!(sender_key:, session:)
        create!(
          sender_key:   sender_key,
          session_id:   session.session_id,
          pickle:       session.pickle(Crypto.pickle_key),
          last_used_at: Time.now
        )
      end
    end
  end
end
