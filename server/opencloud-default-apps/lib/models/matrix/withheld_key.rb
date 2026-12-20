# frozen_string_literal: true

module Models
  module Matrix
    class WithheldKey < ActiveRecord::Base
      self.table_name = "matrix_withheld_keys"

      UNVERIFIED   = "m.unverified"
      BLACKLISTED  = "m.blacklisted"
      UNAUTHORISED = "m.unauthorised"
      NO_OLM       = "m.no_olm"
      CODES        = [UNVERIFIED, BLACKLISTED, UNAUTHORISED, NO_OLM].freeze

      MESSAGES = {
        UNVERIFIED => "The sender did not share this message with unverified devices.",
        BLACKLISTED => "The sender has blocked this device.",
        UNAUTHORISED => "The sender did not consider this device authorised to read this.",
        NO_OLM => "The sender had no way to reach this device with the key."
      }.freeze

      validates :room_id, presence: true
      validates :session_id, presence: true, uniqueness: true
      validates :code, inclusion: {in: CODES}

      scope :in_room, ->(room_id){where(room_id: room_id)}

      def explanation
        if reason.to_s.empty?
          MESSAGES.fetch(code, "The sender did not share this message's key.")
        else
          reason
        end
      end

      def events
        Event.where(room_id: room_id, session_id: session_id)
      end
    end
  end
end
