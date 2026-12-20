# frozen_string_literal: true

module Models
  module Matrix
    class Device < ActiveRecord::Base
      self.table_name = "matrix_devices"

      UNSET       = "unset"
      VERIFIED    = "verified"
      BLACKLISTED = "blacklisted"
      IGNORED     = "ignored"
      TRUST_STATES = [UNSET, VERIFIED, BLACKLISTED, IGNORED].freeze

      validates :matrix_user_id, presence: true
      validates :device_id, presence: true, uniqueness: {scope: :matrix_user_id}
      validates :trust_state, inclusion: {in: TRUST_STATES}

      scope :of_user, ->(matrix_user_id){where(matrix_user_id: matrix_user_id)}

      scope :live, ->{where(deleted: false)}

      scope :verified, ->{where(trust_state: VERIFIED)}
      scope :blacklisted, ->{where(trust_state: BLACKLISTED)}

      scope :sendable, ->{live.where.not(trust_state: [BLACKLISTED, IGNORED])}

      scope :with_identity_key, ->(key){where(identity_key: key)}

      def verified?    = trust_state == VERIFIED
      def blacklisted? = trust_state == BLACKLISTED
      def sendable?    = !deleted && ![BLACKLISTED, IGNORED].include?(trust_state)

      def curve25519 = identity_key
      def ed25519    = fingerprint

      def olm_sessions
        OlmSession.with_peer(identity_key)
      end
    end
  end
end
