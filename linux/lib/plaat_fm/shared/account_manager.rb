#!/usr/bin/env ruby
#
# account_manager.rb
# Copyright (C) 2026 nathan <nathan@elitedesk>
#
# Distributed under terms of the MIT license.
#

require "json"
require "securerandom"
require "time"
require "uri"

require_relative "../shared"

module PlaatFm
  module Shared
    class AccountManager
      Account = GLib::Object.define(:id, :server_url, :username, :last_used)

      SCHEMA = "fm.plaat.app.opencloud.account"
      RESERVED = %w[xdg:schema account_id server_url username last_used current].freeze

      # @parameter certificates [PlaatFm::Shared::CertificateManager, nil] overrides the GTK singleton, for tests.
      def initialize(certificates: nil)
        @certificates = certificates
      end

      def accounts
        items.map { |item| account_for(item) }.sort_by { |account| account.last_used.to_s }.reverse
      end

      def current
        items.find { |item| item.attributes["current"] == "true" }&.then { |item| account_for(item) }
      end

      def switch(account)
        items.each do |item|
          current = (item.attributes["account_id"] == account&.id).to_s

          unless item.attributes["current"] == current
            item.unlock
            item.attributes = item.attributes.merge("current" => current)
          end
        end

        account
      end

      def find(server_url:, username:)
        items.find do |item|
          item.attributes["server_url"] == server_url.to_s && item.attributes["username"] == username.to_s
        end&.then { |item| account_for(item) }
      end

      def remember(server_url:, username:, token:, **settings)
        account = find(server_url: server_url, username: username) ||
          Account.new(SecureRandom.uuid, server_url.to_s, username.to_s, nil)

        write(account, token.to_s, settings(account).merge(settings))
        switch(account)
      end

      def token(account)
        item_for(account).tap do |item|
          item&.unlock
        end&.secret
      end

      def settings(account)
        item_for(account)&.attributes&.reject { |key, _value| RESERVED.include?(key) }&.transform_values { |value| decode(value) } || {}
      end

      def update(account, **settings)
        write(account, token(account), self.settings(account).merge(settings))
        account
      end

      def forget(account)
        host = URI.parse(account.server_url.to_s).host.to_s

        # Decide before deleting: a read-after-delete can still return the deleted item and wrongly keep the certificate.
        still_used = accounts.any? do |other|
          other.id != account.id && URI.parse(other.server_url.to_s).host.to_s == host
        end

        keyring.delete({ "xdg:schema" => SCHEMA, "account_id" => account.id })

        unless still_used
          (@certificates || Gio::Application.default&.certificate_manager)&.forget(account.server_url.to_s)
        end

        nil
      end

      private

        def keyring = Oo7::Keyring.new.tap(&:unlock)

        def items = keyring.search({ "xdg:schema" => SCHEMA })

        def item_for(account) = keyring.search({ "xdg:schema" => SCHEMA, "account_id" => account.id }).first

        def account_for(item)
          Account.new(
            item.attributes["account_id"],
            item.attributes["server_url"],
            item.attributes["username"],
            item.attributes["last_used"]
          )
        end

        def write(account, token, settings)
          current = (self.current&.id == account.id).to_s
          keyring.delete({ "xdg:schema" => SCHEMA, "account_id" => account.id })

          keyring.create(
            "OpenCloud app token (#{account.username}@#{account.server_url})",
            {
              "xdg:schema" => SCHEMA,
              "account_id" => account.id,
              "server_url" => account.server_url,
              "username" => account.username,
              "last_used" => Time.now.utc.iso8601,
              "current" => current
            }.merge(encode(settings)),
            token.to_s,
            true
          )
        end

        def encode(settings) = settings.to_h { |key, value| [key.to_s, JSON.generate(value)] }

        def decode(value) = JSON.parse(value, quirks_mode: true)
    end
  end
end
