# frozen_string_literal: true

module Models
  module Matrix
    class Media < ActiveRecord::Base
      self.table_name = "matrix_media"

      FILE = "file"

      validates :uri, presence: true
      validates :format, presence: true, uniqueness: {scope: :uri}

      scope :for_uri, ->(uri){where(uri: uri)}

      scope :evictable, ->{where(ignore_policy: false).order(:last_access)}

      def retain? = !!ignore_policy

      def touch!
        update!(last_access: (Time.now.to_f * 1000).to_i)
      end

      def self.fetch(uri:, format: FILE)
        find_by(uri: uri, format: format)&.tap(&:touch!)
      end

      def self.store!(uri:, data:, format: FILE, ignore_policy: false)
        find_or_initialize_by(uri: uri, format: format).update!(
          data:          data,
          last_access:   (Time.now.to_f * 1000).to_i,
          ignore_policy: ignore_policy
        )
      end
    end
  end
end
