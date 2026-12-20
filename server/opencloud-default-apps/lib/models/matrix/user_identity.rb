# frozen_string_literal: true

module Models
  module Matrix
    class UserIdentity < ActiveRecord::Base
      self.table_name = "matrix_user_identities"

      validates :matrix_user_id, presence: true, uniqueness: true

      scope :own, ->{where(own: true)}

      scope :others, ->{where(own: false)}
      scope :verified, ->{where(verified: true)}

      def cross_signed? = !master_key.nil?

      def devices
        Device.where(matrix_user_id: matrix_user_id)
      end
    end
  end
end
