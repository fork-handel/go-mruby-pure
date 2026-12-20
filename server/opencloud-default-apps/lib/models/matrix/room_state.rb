# frozen_string_literal: true

module Models
  module Matrix
    class RoomState < ActiveRecord::Base
      self.table_name = "matrix_room_state"

      validates :room_id, :event_type, presence: true
      validates :state_key, uniqueness: {scope: %i[room_id event_type]}

      scope :in_room, ->(room_id){where(room_id: room_id)}
      scope :of_type, ->(type){where(event_type: type)}

      scope :singular, ->(type){where(event_type: type, state_key: "")}

      scope :stripped, ->{where(stripped: true)}
      scope :synced, ->{where(stripped: false)}

      def self.content_for(room_id:, event_type:, state_key: "")
        find_by(
          room_id:    room_id,
          event_type: event_type,
          state_key:  state_key
        )&.content
      end
    end
  end
end
