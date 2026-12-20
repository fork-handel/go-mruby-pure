# frozen_string_literal: true

module Models
  module Matrix
    class SecretsInbox < ActiveRecord::Base
      self.table_name = "matrix_secrets_inbox"

      MASTER       = "m.cross_signing.master"
      SELF_SIGNING = "m.cross_signing.self_signing"
      USER_SIGNING = "m.cross_signing.user_signing"
      MEGOLM_BACKUP = "m.megolm_backup.v1"
      NAMES = [MASTER, SELF_SIGNING, USER_SIGNING, MEGOLM_BACKUP].freeze

      validates :secret_name, :secret, presence: true

      scope :named, ->(secret_name){where(secret_name: secret_name)}

      scope :newest_first, ->{order(created_at: :desc)}
    end
  end
end
