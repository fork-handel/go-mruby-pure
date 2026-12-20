# frozen_string_literal: true

module Models
  module Matrix
    class KV < ActiveRecord::Base
      self.table_name = "matrix_kv"

      SYNC_TOKEN         = "sync_token"
      SUPPORTED_VERSIONS = "supported_versions"
      WELL_KNOWN         = "well_known"
      HOMESERVER_CAPABILITIES = "homeserver_capabilities"
      UTD_HOOK_MANAGER_DATA   = "utd_hook_manager_data"
      ONE_TIME_KEY_ALREADY_UPLOADED = "one_time_key_already_uploaded"
      THREAD_SUBSCRIPTIONS_CATCHUP_TOKENS = "thread_subscriptions_catchup_tokens"

      FILTER                = "filter"
      USER_AVATAR_URL       = "user_avatar_url"
      RECENTLY_VISITED_ROOMS = "recently_visited_rooms"
      COMPOSER_DRAFT        = "composer_draft"
      SEEN_KNOCK_REQUESTS   = "seen_knock_requests"
      PRESENCE              = "presence"

      validates :key, presence: true, uniqueness: true

      def self.key_for(name, *subject)
        [name, *subject].join(":")
      end

      def self.[](name, *subject)
        find_by(key: key_for(name, *subject))&.value
      end

      def self.[]=(name, value)
        set!(name, value)
      end

      def self.set!(name, value, *subject)
        find_or_initialize_by(key: key_for(name, *subject)).update!(value: value)
      end

      def self.unset!(name, *subject)
        where(key: key_for(name, *subject)).delete_all
      end

      def self.sync_token = self[SYNC_TOKEN]

      def self.sync_token=(token)
        set!(SYNC_TOKEN, token)
      end

      def self.composer_draft(room_id, thread_root = nil)
        self[COMPOSER_DRAFT, *[room_id, thread_root].compact]
      end

      def self.set_composer_draft!(room_id, draft, thread_root: nil)
        set!(COMPOSER_DRAFT, draft, *[room_id, thread_root].compact)
      end
    end
  end
end
