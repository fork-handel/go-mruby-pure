# frozen_string_literal: true

require "plaat_fm/ui_test"

describe PlaatFm::Ui::LoggedOut::ServerPage do
  include PlaatFmUi

  it "asks for a server" do
    visit :server

    expect(page).to have_text("Server URL")
    expect(page).to have_text("Connect")
  end

  it "will not connect until the server is one the app can use" do
    visit :server

    fill_in "Server URL", with: ""
    expect(find("Connect").sensitive?).to be == false

    fill_in "Server URL", with: "not a url"
    expect(find("Connect").sensitive?).to be == false

    fill_in "Server URL", with: "example.com"
    expect(find("Connect").sensitive?).to be == true
  end

  it "marks a server it cannot use, and leaves an empty field alone" do
    visit :server

    fill_in "Server URL", with: "not a url"
    expect(find("Server URL").css_classes).to be(:include?, "error")

    fill_in "Server URL", with: "example.com"
    expect(find("Server URL").css_classes).not.to be(:include?, "error")

    fill_in "Server URL", with: ""
    expect(find("Server URL").css_classes).not.to be(:include?, "error")
  end

  it "accepts what the auth machine accepts" do
    form = PlaatFm::Ui::LoggedOut::ServerPage::Content::ServerForm::ServerFormData

    {
      "" => false,
      "not a url" => false,
      "https://" => false,
      "ftp://example.com" => false,
      "example.com" => true,
      "https://example.com" => true,
      "http://127.0.0.1:18473" => true
    }.each do |typed, expected|
      expect(form.new(server_url: typed, valid: false).valid?).to be == expected
    end
  end
end
