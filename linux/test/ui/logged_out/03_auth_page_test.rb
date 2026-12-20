# frozen_string_literal: true

require "plaat_fm/ui_test"

describe PlaatFm::Ui::LoggedOut::AuthPage do
  include PlaatFmUi

  it "waits for the browser" do
    visit :auth

    expect(page).to have_text("Sign In")
    expect(page).to have_text("Copy Link")
    expect(page).to have_text("Cancel")
  end

  it "says it is completing once the browser has answered" do
    visit :auth
    content.show_completing
    pump

    expect(content.stack.visible_child_name).to be == "completing"
    expect(page).to have_text("Completing sign-in")
  end

  it "says why it could not sign in" do
    visit :auth
    content.show_error("The server refused the authorization request.")
    pump

    expect(content.stack.visible_child_name).to be == "error"
    expect(page).to have_text("Could not sign in")
    expect(page).to have_text("Try Again")
    expect(content.error_page.description).to be == "The server refused the authorization request."
  end

  it "goes back to waiting" do
    visit :auth
    content.show_waiting
    pump

    expect(content.stack.visible_child_name).to be == "waiting"
  end
end
