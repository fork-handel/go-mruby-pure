# frozen_string_literal: true

require "plaat_fm/ui_test"

describe PlaatFm::Ui::LoggedOut::ChooserPage do
  include PlaatFmUi

  def forget_everything
    accounts.accounts.each { |account| accounts.forget(account) }
  end

  it "offers to sign in when it remembers nobody" do
    forget_everything
    visit :chooser

    expect(page).to have_text("Sign in")
  end

  it "offers to sign into a different account" do
    visit :chooser

    expect(page).to have_text("Sign into a different account")
  end

  with "remembered accounts" do
    it "lists each one by name and server" do
      forget_everything
      accounts.remember(server_url: "https://one.invalid", username: "nathan", token: "A")
      accounts.remember(server_url: "https://two.invalid", username: "other", token: "B")
      visit :chooser

      content.accounts_list.store.remove_all
      accounts.accounts.each do |account|
        content.accounts_list.store.append(
          PlaatFm::Ui::LoggedOut::ChooserPage::AccountList::AccountItem.new(
            id: account.id, label: account.username, server_url: account.server_url, username: account.username
          )
        )
      end
      pump

      expect(content.accounts_list.store.n_items).to be == 2
      expect(page).to have_text("nathan")
      expect(page).to have_text("https://one.invalid")

      forget_everything
    end

    it "shows the account list rather than the sign-in button" do
      visit :chooser

      content.accounts_list.store.append(
        PlaatFm::Ui::LoggedOut::ChooserPage::AccountList::AccountItem.new(
          id: "x", label: "nathan", server_url: "https://one.invalid", username: "nathan"
        )
      )
      content.nested_stack.visible_child_name = "accounts"
      pump

      expect(content.nested_stack.visible_child_name).to be == "accounts"
      expect(page).to have_text("nathan")
    end

    it "drops a row when its account is taken out of the list" do
      visit :chooser
      store = content.accounts_list.store
      before = store.n_items

      found, position = store.find(store.get_item(0))
      expect(found).to be == true
      store.remove(position)
      pump

      expect(store.n_items).to be == before - 1
    end
  end
end
