# frozen_string_literal: true

require_relative "crypto"

module Models
  module Matrix
    class MegolmInboundSession < ActiveRecord::Base
      self.table_name = "matrix_megolm_inbound_sessions"

      validates :session_id, presence: true, uniqueness: true
      validates :room_id, :sender_key, :pickle, presence: true

      def self.store!(room_id:, session_id:, sender_key:, session_key:)
        if where(session_id: session_id).exists?
          nil
        else
          inbound = Async::Matrix::E2EE::InboundGroupSession.new(session_key)
          persist!(
            room_id:    room_id,
            session_id: session_id,
            sender_key: sender_key,
            inbound:    inbound
          )
        end
      end

      def self.import!(room_id:, session_id:, sender_key:, exported_key:)
        if where(session_id: session_id).exists?
          nil
        else
          inbound = Async::Matrix::E2EE::InboundGroupSession.import(exported_key)
          persist!(
            room_id:    room_id,
            session_id: session_id,
            sender_key: sender_key,
            inbound:    inbound
          )
        end
      end

      def self.persist!(room_id:, session_id:, sender_key:, inbound:)
        create!(
          room_id:    room_id,
          session_id: session_id,
          sender_key: sender_key,
          pickle:     inbound.pickle(Crypto.pickle_key)
        )
      end

      def session
        @session ||= Async::Matrix::E2EE::InboundGroupSession.from_pickle(
          pickle, Crypto.pickle_key
        )
      end
    end
  end
end
