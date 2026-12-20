# frozen_string_literal: true

module Models
  module Matrix
    class GlobalProfile < ActiveRecord::Base
      self.table_name = "matrix_global_profiles"

      validates :matrix_user_id, presence: true, uniqueness: true

      def name
        if display_name.to_s.empty?
          matrix_user_id
        else
          display_name
        end
      end

      def localpart = matrix_user_id.to_s.sub(/\A@/, "").split(":").first
    end
  end
end
