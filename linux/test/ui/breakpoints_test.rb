# frozen_string_literal: true

require "plaat_fm/ui_test"

describe PlaatFm::Ui::Window::Breakpoints::SmallScreen do
  include PlaatFmUi

  def resize(width)
    window.set_default_size(width, 700)
    window.present
    pump(timeout: 0.3)
  end

  it "folds the sidebar away on a narrow window" do
    resize(1200)
    expect(window.split_view.collapsed?).to be == false

    resize(500)
    expect(window.split_view.collapsed?).to be == true
  end

  it "offers the sidebar button only while folded" do
    resize(500)
    expect(window.toolbar.show_sidebar_button).to be == true

    resize(1200)
    expect(window.toolbar.show_sidebar_button).to be == false
  end

  it "drops the view and history controls when narrow" do
    resize(1200)
    expect(window.toolbar.show_view_controls).to be == true
    expect(window.toolbar.show_history_controls).to be == true

    resize(500)
    expect(window.toolbar.show_view_controls).to be == false
    expect(window.toolbar.show_history_controls).to be == false
  end

  it "reveals the action bar when narrow" do
    resize(1200)
    expect(window.action_bar.revealed?).to be == false

    resize(500)
    expect(window.action_bar.revealed?).to be == true
  end

  it "offers the tab overview from the action bar when narrow" do
    resize(500)

    session.widgets(window.action_bar).grep(Adwaita::TabButton).first.then do |tab_button|
      expect(tab_button).not.to be_nil
      expect(tab_button.view).to be == window.tab_view
      expect(tab_button.action_name).to be == "win.open-tab-overview"
    end
  end

  it "hides the tab bar when narrow" do
    resize(1200)
    expect(window.tab_bar.visible?).to be == true

    resize(500)
    expect(window.tab_bar.visible?).to be == false
  end

  it "folds the details away on a narrow window" do
    resize(1200)
    expect(window.details_split_view.collapsed?).to be == false

    resize(500)
    expect(window.details_split_view.collapsed?).to be == true
  end

  it "keeps the details button whatever the width" do
    resize(500)
    expect(window.toolbar.show_details_button_widget.visible?).to be == true

    resize(1200)
    expect(window.toolbar.show_details_button_widget.visible?).to be == true
  end

  it "leaves the details hidden across both breakpoints" do
    resize(1200)
    window.toolbar.show_details_button_widget.active = false
    pump
    expect(window.details_split_view.show_sidebar?).to be == false

    resize(500)
    expect(window.details_split_view.show_sidebar?).to be == false

    resize(1200)
    expect(window.details_split_view.show_sidebar?).to be == false
  end

  it "keeps the details shown across both breakpoints" do
    resize(1200)
    window.toolbar.show_details_button_widget.active = true
    pump
    expect(window.details_split_view.show_sidebar?).to be == true

    resize(500)
    expect(window.details_split_view.show_sidebar?).to be == true

    resize(1200)
    expect(window.details_split_view.show_sidebar?).to be == true

    window.toolbar.show_details_button_widget.active = false
    pump
  end

  it "lets the sidebar be swiped when narrow" do
    resize(500)
    expect(window.split_view.enable_show_gesture?).to be == true
    expect(window.split_view.enable_hide_gesture?).to be == true
  end

  it "lets the sidebar be toggled once the breakpoint has folded it" do
    resize(500)
    window.split_view.show_sidebar = false
    pump

    expect(window.lookup_action("toggle-sidebar").enabled?).to be == true

    window.activate_action("toggle-sidebar", nil)
    pump
    expect(window.split_view.show_sidebar?).to be == true

    window.activate_action("toggle-sidebar", nil)
    pump
    expect(window.split_view.show_sidebar?).to be == false
  end

  it "takes the toggle away again when the window grows" do
    resize(500)
    expect(window.lookup_action("toggle-sidebar").enabled?).to be == true

    resize(1200)
    expect(window.lookup_action("toggle-sidebar").enabled?).to be == false
  end

  it "puts it all back when the window grows again" do
    resize(500)
    resize(1200)

    expect(window.split_view.collapsed?).to be == false
    expect(window.tab_bar.visible?).to be == true
    expect(window.action_bar.revealed?).to be == false
  end
end
