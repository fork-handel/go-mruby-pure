# frozen_string_literal: true

require "plaat_fm/ui_test"

describe PlaatFm::Ui::Application do
  include PlaatFmUi

  it "boots" do
    expect(application).to be_a(PlaatFm::Ui::Application)
    expect(application.application_id).to be == PlaatFm::Ui::Application::SCHEMA_ID
  end

  it "opens a window" do
    expect(application.windows).not.to be(:empty?)
    expect(window).to be_a(PlaatFm::Ui::Window)
  end

  it "opens on the chooser, signed out" do
    expect(window.auth_stack.visible_child_name).to be == "logged-out"
    expect(window.logged_out_view.navigation_view.visible_page.tag).to be == "chooser"
  end

  it "builds what it owns" do
    expect(application.config).to be_a(PlaatFm::Shared::Configuration)
    expect(application.account_manager).to be_a(PlaatFm::Shared::AccountManager)
    expect(application.certificate_manager).to be_a(PlaatFm::Shared::CertificateManager)
  end

  with "app.quit" do
    # Stub: activating it would close the application every example shares.
    it "is there to be activated" do
      expect(application.lookup_action("quit")).not.to be == nil
    end
  end

  with "app.new-window" do
    it "opens another window" do
      before = application.windows.length
      application.activate_action("new-window", nil)
      pump

      expect(application.windows.length).to be == before + 1

      application.windows.first.close
      pump
    end
  end

  with "app.clone-window" do
    it "opens another window" do
      before = application.windows.length
      application.activate_action("clone-window", nil)
      pump

      expect(application.windows.length).to be == before + 1

      application.windows.first.close
      pump
    end
  end

  it "keeps GTK command-line handling authoritative" do
    expect(PlaatFm::Ui::Application::FLAGS).to be == [:handles_open, :handles_command_line]
    expect(application.lookup_action("new-window")).not.to be == nil
    expect(application.lookup_action("quit")).not.to be == nil
  end
end
