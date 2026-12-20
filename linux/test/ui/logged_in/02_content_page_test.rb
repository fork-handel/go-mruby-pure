# frozen_string_literal: true

require "plaat_fm/ui_test"

describe PlaatFm::Ui::LoggedIn::ContentPage do
  include PlaatFmUi

  it "can be reached from the signed-in side" do
    visit :content

    expect(window).to be_showing(:logged_in)
    expect(page.tag).to be == "content"
  end

  it "goes back to the main page" do
    visit :content
    visit :main

    expect(page.tag).to be == "main"
  end
end
