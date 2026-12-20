# frozen_string_literal: true

module Models
  module Matrix
    class KeyRequest < ActiveRecord::Base
      self.table_name = "matrix_key_requests"

      validates :request_id, presence: true, uniqueness: true

      scope :unsent, ->{where(sent_out: false)}
      scope :sent, ->{where(sent_out: true)}

      scope :for_session, ->(session_id){where("info ->> 'session_id' = ?", session_id)}

      def sent? = !!sent_out

      def session_id = info["session_id"]
      def room_id    = info["room_id"]

      def blocked_events
        Event.where(room_id: room_id, session_id: session_id)
      end
    end
  end
end
