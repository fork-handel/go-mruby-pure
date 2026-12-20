# frozen_string_literal: true

module Models
  module Matrix
    class Room < ActiveRecord::Base
      self.table_name = "matrix_rooms"

      validates :room_id, presence: true, uniqueness: true

      scope :joined, ->{where(membership: "join")}
      scope :not_space, ->{where(space: false)}
      scope :spaces, ->{where(space: true)}
      scope :by_activity, ->{order(Arel.sql("last_activity_at DESC NULLS LAST"))}

      def title
        display_name || name || canonical_alias || room_id
      end

      def preview        = latest_event&.dig("content", "body")
      def preview_sender = latest_event&.dig("sender")

      def events
        Event.where(room_id: room_id)
      end

      def members
        RoomMember.where(room_id: room_id)
      end

      def power_levels
        RoomState.content_for(room_id: room_id, event_type: "m.room.power_levels") || {}
      end

      def power_level_for(action, default: 50)
        power_levels[action.to_s] || default
      end

      def power_level_of(member_id)
        power_levels.dig("users", member_id) || power_levels["users_default"] || 0
      end

      def can_send_state?(event_type, member_id)
        bar = power_levels.dig("events", event_type) ||
              power_levels["state_default"] ||
              50
        power_level_of(member_id).to_i >= bar.to_i
      end

      def tags
        AccountData.content_for(room_id: room_id, event_type: AccountData::TAG)&.fetch("tags", {}) || {}
      end

      def children
        RoomState.in_room(room_id).of_type("m.space.child").pluck(:state_key)
      end
    end
  end
end
