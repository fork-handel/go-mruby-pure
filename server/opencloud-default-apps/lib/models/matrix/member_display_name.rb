# frozen_string_literal: true

module Models
  module Matrix
    class MemberDisplayName < ActiveRecord::Base
      self.table_name = "matrix_member_display_names"

      validates :room_id, presence: true
      validates :display_name, presence: true, uniqueness: {scope: :room_id}

      scope :in_room, ->(room_id){where(room_id: room_id)}

      def ambiguous? = member_ids.length > 1

      def disambiguated(member_id)
        if ambiguous?
          "#{display_name} (#{member_id})"
        else
          display_name
        end
      end

      def self.render(room_id:, member_id:, display_name:)
        if display_name.to_s.empty?
          member_id
        else
          row = find_by(room_id: room_id, display_name: display_name)
          row&.disambiguated(member_id) || display_name
        end
      end
    end
  end
end
