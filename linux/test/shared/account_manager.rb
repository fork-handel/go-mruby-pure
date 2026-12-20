# frozen_string_literal: true

require "glib2"
require "gio2"

require_relative "../../lib/plaat_fm/shared/g_signal"
require_relative "../../lib/glib/object"
require_relative "../../lib/plaat_fm/shared/account_manager"

describe PlaatFm::Shared::AccountManager do
  Account = PlaatFm::Shared::AccountManager::Account

  def account(id, server_url, username = "user")
    Account.new(id, server_url, username, nil)
  end

  def fake_certificates(forgotten)
    Object.new.tap do |certificates|
      certificates.define_singleton_method(:forget) { |url| forgotten << url }
    end
  end

  def fake_keyring(&after_delete)
    Object.new.tap do |keyring|
      keyring.define_singleton_method(:delete) do |_attributes|
        after_delete&.call
      end
    end
  end

  let(:forgotten) { [] }
  let(:manager) { PlaatFm::Shared::AccountManager.new(certificates: fake_certificates(forgotten)) }

  it "forgets the host's certificate when the last account is removed" do
    removed = account("a", "https://example.test")
    ring = fake_keyring
    manager.define_singleton_method(:accounts) { [removed] }
    manager.define_singleton_method(:keyring) { ring }

    manager.forget(removed)

    expect(forgotten).to be == ["https://example.test"]
  end

  it "keeps the host's certificate while another account uses it" do
    removed = account("a", "https://example.test")
    other = account("b", "https://example.test", "other")
    ring = fake_keyring
    manager.define_singleton_method(:accounts) { [removed, other] }
    manager.define_singleton_method(:keyring) { ring }

    manager.forget(removed)

    expect(forgotten).to be(:empty?)
  end

  it "decides before deleting, so a read-after-delete cannot keep the certificate" do
    removed = account("a", "https://example.test")
    visible = [removed]
    ring = fake_keyring { visible << removed }
    manager.define_singleton_method(:accounts) { visible }
    manager.define_singleton_method(:keyring) { ring }

    manager.forget(removed)

    expect(forgotten).to be == ["https://example.test"]
  end

  it "removes the account from the keyring" do
    removed = account("a", "https://example.test")
    deleted = []
    manager.define_singleton_method(:accounts) { [removed] }
    keyring = Object.new.tap do |fake|
      fake.define_singleton_method(:delete) { |attributes| deleted << attributes }
    end
    manager.define_singleton_method(:keyring) { keyring }

    manager.forget(removed)

    expect(deleted).to be == [{ "xdg:schema" => PlaatFm::Shared::AccountManager::SCHEMA, "account_id" => "a" }]
  end
end
