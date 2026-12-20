# frozen_string_literal: true

require "plaat_fm/ui_test"

describe PlaatFm::Ui::Window do
  include PlaatFmUi

  it "is on screen" do
    expect(window.visible?).to be == true
  end

  it "is signed out until an account is chosen" do
    window.show_logged_out
    pump

    expect(window).to be_showing(:logged_out)
  end

  it "opens with a tab" do
    expect(window.tab_view.n_pages).to be > 0
  end

  it "switches between the signed-in and signed-out sides" do
    window.show_logged_in
    pump
    expect(window).to be_showing(:logged_in)

    window.show_logged_out
    pump
    expect(window).to be_showing(:logged_out)
  end

  with "win.new-tab" do
    it "opens another tab" do
      before = window.tab_view.n_pages
      window.activate_action("new-tab", nil)
      pump

      expect(window.tab_view.n_pages).to be == before + 1
    end
  end

  with "win.close-current-view" do
    it "closes the open tab while others remain" do
      window.activate_action("new-tab", nil)
      window.activate_action("new-tab", nil)
      pump

      before = window.tab_view.n_pages
      window.activate_action("close-current-view", nil)
      pump

      expect(window.tab_view.n_pages).to be == before - 1
    end
  end

  with "win.open-tab-overview" do
    it "opens the overview" do
      window.tab_overview.open = false
      pump

      window.activate_action("open-tab-overview", nil)
      pump

      expect(window.tab_overview.open?).to be == true

      window.tab_overview.open = false
      pump
    end
  end

  with "win.tab-move-left and win.tab-move-right" do
    it "moves the open tab along" do
      3.times { window.activate_action("new-tab", nil) }
      pump

      pages = Array.new(window.tab_view.n_pages) { |index| window.tab_view.get_nth_page(index) }
      window.tab_view.selected_page = pages[1]
      pump

      window.activate_action("tab-move-right", nil)
      pump
      expect(window.tab_view.get_nth_page(2)).to be == pages[1]

      window.activate_action("tab-move-left", nil)
      pump
      expect(window.tab_view.get_nth_page(1)).to be == pages[1]
    end
  end

  with "win.toggle-sidebar" do
    it "is only offered once the layout has collapsed" do
      window.split_view.collapsed = false
      pump
      expect(window.lookup_action("toggle-sidebar").enabled?).to be == false

      window.split_view.collapsed = true
      pump
      expect(window.lookup_action("toggle-sidebar").enabled?).to be == true

      window.split_view.collapsed = false
      pump
    end

    it "shows and hides the sidebar" do
      window.split_view.collapsed = true
      window.split_view.show_sidebar = false
      pump

      window.activate_action("toggle-sidebar", nil)
      pump
      expect(window.split_view.show_sidebar?).to be == true

      window.activate_action("toggle-sidebar", nil)
      pump
      expect(window.split_view.show_sidebar?).to be == false

      window.split_view.collapsed = false
      pump
    end

    it "keeps the header button in step with the sidebar" do
      window.split_view.collapsed = true
      window.split_view.show_sidebar = false
      pump

      button = window.main_view.content_view.header.show_sidebar_button_widget
      expect(button.active?).to be == false

      window.activate_action("toggle-sidebar", nil)
      pump
      expect(button.active?).to be == true

      window.split_view.collapsed = false
      pump
    end
  end

  with "win.go-to-tab" do
    it "selects the tab at that position" do
      3.times { window.activate_action("new-tab", nil) }
      pump

      wanted = window.tab_view.get_nth_page(0)
      window.activate_action("go-to-tab", GLib::Variant.new(0, "i"))
      pump

      expect(window.tab_view.selected_page).to be == wanted
    end
  end
end
