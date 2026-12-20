# frozen_string_literal: true

require "plaat_fm/ui_test"

describe PlaatFm::Ui::LoggedIn::MainPage do
  include PlaatFmUi

  it "is what the signed-in side opens on" do
    visit :main

    expect(window).to be_showing(:logged_in)
    expect(page.tag).to be == "main"
  end

  with "its layout" do
    it "puts the tab bar above the tabs" do
      visit :main

      expect(page.content_view).to be_a(Adwaita::ToolbarView)
      expect(page.content_view.content).to be == page.tab_view
      expect(page.tab_bar.view).to be == page.tab_view
    end

    it "has the tab view and its bar on screen" do
      visit :main

      expect(session.widgets(page)).to be(:include?, page.tab_view)
      expect(session.widgets(page)).to be(:include?, page.tab_bar)
    end

    it "puts the tabs beside the sidebar" do
      visit :main

      expect(page.split_view.sidebar).to be == page.sidebar
      expect(page.split_view.content).to be == page.details_split_view
    end

    it "puts the details on the far side of the tabs" do
      visit :main

      expect(page.details_split_view.sidebar).to be == page.details
      expect(page.details_split_view.content).to be == page.content_view
      expect(page.details_split_view.sidebar_position).to be == :end
    end

    it "keeps the details hidden until they are asked for" do
      visit :main

      expect(page.details_split_view.show_sidebar?).to be == false
    end

    it "always offers the details button" do
      visit :main

      expect(page.toolbar.show_details_button_widget).to be(:visible?)
    end

    it "shows the details when the button is pressed" do
      visit :main

      page.toolbar.show_details_button_widget.active = true
      pump

      expect(page.details_split_view.show_sidebar?).to be == true
    end

    it "drives the overview from the same tab view" do
      visit :main

      expect(page.tab_overview.view).to be == page.tab_view
      expect(page.tab_overview.child).to be == page.split_view
    end
  end

  with "tabs" do
    it "opens one" do
      visit :main

      before = page.tab_view.n_pages
      window.activate_action("new-tab", nil)
      pump

      expect(page.tab_view.n_pages).to be == before + 1
    end

    it "selects the tab it just opened" do
      visit :main

      window.activate_action("new-tab", nil)
      pump
      opened = page.tab_view.selected_page

      expect(opened).not.to be == nil
      expect(page.tab_view.get_nth_page(page.tab_view.n_pages - 1)).to be == opened
    end

    it "puts a page's content in the tab" do
      visit :main

      window.activate_action("new-tab", nil)
      pump

      expect(page.tab_view.selected_page.child).to be_a(PlaatFm::Ui::LoggedIn::WebView)
    end

    it "closes one" do
      visit :main

      window.activate_action("new-tab", nil)
      window.activate_action("new-tab", nil)
      pump

      before = page.tab_view.n_pages
      window.activate_action("close-current-view", nil)
      pump

      expect(page.tab_view.n_pages).to be == before - 1
    end

    it "moves one along and back" do
      visit :main

      3.times { window.activate_action("new-tab", nil) }
      pump

      pages = Array.new(page.tab_view.n_pages) { |index| page.tab_view.get_nth_page(index) }
      page.tab_view.selected_page = pages[1]
      pump

      window.activate_action("tab-move-right", nil)
      pump
      expect(page.tab_view.get_nth_page(2)).to be == pages[1]

      window.activate_action("tab-move-left", nil)
      pump
      expect(page.tab_view.get_nth_page(1)).to be == pages[1]
    end

    it "goes to one by position" do
      visit :main

      3.times { window.activate_action("new-tab", nil) }
      pump

      wanted = page.tab_view.get_nth_page(0)
      window.activate_action("go-to-tab", GLib::Variant.new(0, "i"))
      pump

      expect(page.tab_view.selected_page).to be == wanted
    end

    it "opens the overview over them" do
      visit :main
      page.tab_overview.open = false
      pump

      window.activate_action("open-tab-overview", nil)
      pump

      expect(page.tab_overview.open?).to be == true

      page.tab_overview.open = false
      pump
    end
  end
end
