# frozen_string_literal: true

require "securerandom"

module Models
  module Matrix
    class Credential < ActiveRecord::Base
      self.table_name = "matrix_credentials"

      DEVICE_ID_LENGTH = 10

      encrypts :access_token
      encrypts :refresh_token

      validates :device_id, presence: true
      validates :homeserver_url, presence: true
      validates :matrix_user_id, presence: true

      def self.generate_device_id
        SecureRandom.alphanumeric(DEVICE_ID_LENGTH)
      end

      def self.for(homeserver_url)
        record = first
        if record && record.homeserver_url == homeserver_url
          record
        end
      end

      def expired?(skew_ms = 0)
        if expires_at.nil?
          false
        else
          expires_at - skew_ms <= (Time.now.to_f * 1000).to_i
        end
      end

      def usable?
        !access_token.to_s.empty? && !matrix_user_id.to_s.empty?
      end
    end
  end
end
