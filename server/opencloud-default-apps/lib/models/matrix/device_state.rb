# frozen_string_literal: true

require_relative "crypto"

module Models
  module Matrix
    class DeviceState < ActiveRecord::Base
      self.table_name = "matrix_device_states"

      OTK_THRESHOLD_RATIO = 0.5

      validates :account_pickle, presence: true

      def self.current
        first || create_account!
      end

      def self.create_account!
        account = Async::Matrix::E2EE::Account.new
        create!(
          account_pickle: account.pickle(Crypto.pickle_key)
        )
      end

      def account
        @account ||= Async::Matrix::E2EE::Account.from_pickle(
          account_pickle, Crypto.pickle_key
        )
      end

      def save_account!
        update!(account_pickle: account.pickle(Crypto.pickle_key))
      end

      def needs_one_time_keys?
        otk_count < (account.max_number_of_one_time_keys * OTK_THRESHOLD_RATIO).floor
      end
    end
  end
end
