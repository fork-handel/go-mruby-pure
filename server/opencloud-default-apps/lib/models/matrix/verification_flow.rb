# frozen_string_literal: true

module Models
  module Matrix
    class VerificationFlow < ActiveRecord::Base
      self.table_name = "matrix_verification_flows"

      REQUESTED = "requested"

      READY = "ready"

      STARTED = "started"

      ACCEPTED = "accepted"

      KEYED = "keyed"

      CONFIRMED = "confirmed"

      DONE = "done"

      CANCELLED = "cancelled"

      LIVE = [REQUESTED, READY, STARTED, ACCEPTED, KEYED, CONFIRMED].freeze

      validates :flow_id, :other_user_id, :state, presence: true

      scope :live, ->{where(state: LIVE)}

      scope :newest_first, ->{order(created_at: :desc)}

      def live? = LIVE.include?(state)

      def sas? = methods_offered.to_a.include?("m.sas.v1")
    end
  end
end
