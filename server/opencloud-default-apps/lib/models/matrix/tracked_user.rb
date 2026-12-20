# frozen_string_literal: true

module Models
  module Matrix
    class TrackedUser < ActiveRecord::Base
      self.table_name = "matrix_tracked_users"

      validates :matrix_user_id, presence: true, uniqueness: true

      scope :dirty, ->{where(dirty: true)}
      scope :clean, ->{where(dirty: false)}

      def self.track!(matrix_user_id:)
        find_by(matrix_user_id: matrix_user_id) ||
          create!(matrix_user_id: matrix_user_id)
      end

      def self.mark_dirty!(matrix_user_ids:)
        where(matrix_user_id: matrix_user_ids).update_all(dirty: true)
      end

      def self.mark_clean!(matrix_user_ids:)
        where(matrix_user_id: matrix_user_ids).update_all(dirty: false)
      end
    end
  end
end
