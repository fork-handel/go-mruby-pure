# frozen_string_literal: true

module Models
  module Matrix
    class AccountData < ActiveRecord::Base
      self.table_name = "matrix_account_data"

      TAG           = "m.tag"
      DIRECT        = "m.direct"
      FULLY_READ    = "m.fully_read"
      IGNORED_USERS = "m.ignored_user_list"
      PUSH_RULES    = "m.push_rules"
      MARKED_UNREAD = "m.marked_unread"

      GLOBAL = ""

      validates :event_type, presence: true, uniqueness: {scope: :room_id}

      scope :global, ->{where(room_id: GLOBAL)}
      scope :in_room, ->(room_id){where(room_id: room_id)}
      scope :of_type, ->(type){where(event_type: type)}

      def global? = room_id == GLOBAL

      def self.content_for(event_type:, room_id: GLOBAL)
        row = find_by(room_id: room_id, event_type: event_type) ||
              find_by(room_id: GLOBAL, event_type: event_type)
        row&.content
      end
    end
  end
end
