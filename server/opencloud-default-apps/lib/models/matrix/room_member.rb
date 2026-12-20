# frozen_string_literal: true

module Models
  module Matrix
    class RoomMember < ActiveRecord::Base
      self.table_name = "matrix_room_members"

      ROLES = {100 => "Admin", 50 => "Moderator", 0 => "Default"}.freeze

      validates :member_id, presence: true, uniqueness: {scope: :room_id}

      scope :joined, ->{where(membership: "join")}

      def name
        if display_name.to_s.empty?
          member_id
        else
          display_name
        end
      end

      def power_level
        room&.power_level_of(member_id).to_i
      end

      def role = ROLES.fetch(power_level, "Custom")

      def room
        Room.find_by(room_id: room_id)
      end
    end
  end
end
