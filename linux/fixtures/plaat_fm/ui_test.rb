# frozen_string_literal: true

require "tmpdir"

require "gtk4"
require "adwaita"

require_relative "../../lib/plaat_fm/ui"

module PlaatFm
  module UiTest
    # The one application every example drives, because GTK has one main loop and one display connection, and examples take turns rather than each spawning their own.
    class Session
      LOGGED_IN = %i[main content].freeze

      def self.instance
        @instance ||= new
      end

      def application
        @application ||= PlaatFm::Ui::Application.new.tap do |application|
          application.register(nil)
          application.activate
          pump
        end
      end

      def window = application.active_window || application.windows.first

      # Runs the main loop until nothing is pending, so the tree has settled.
      # @parameter timeout [Numeric] how long to keep pumping.
      # @returns [void]
      def pump(timeout: 0.05)
        context = GLib::MainContext.default
        deadline = Process.clock_gettime(Process::CLOCK_MONOTONIC) + timeout

        while Process.clock_gettime(Process::CLOCK_MONOTONIC) < deadline
          if context.pending?
            context.iteration(false)
          else
            sleep(0.005)
          end
        end

        while context.pending?
          context.iteration(false)
        end
      end

      # Pumps until the block answers with something, or gives up.
      # @parameter timeout [Numeric] how long to wait.
      # @returns [Object] whatever the block answered with.
      def wait(timeout: 5)
        deadline = Process.clock_gettime(Process::CLOCK_MONOTONIC) + timeout
        found = nil

        until found
          found = yield

          if !found && Process.clock_gettime(Process::CLOCK_MONOTONIC) >= deadline
            raise _("Timed out waiting for the interface after %{timeout}s") % { timeout: timeout }
          end

          unless found
            pump
          end
        end

        found
      end

      # Puts the named page on screen.
      # @parameter name [Symbol] one of the signed-out pages.
      # @returns [Gtk::Widget] the page now showing.
      def visit(name)
        if LOGGED_IN.include?(name)
          window.show_logged_in
          navigation = window.logged_in_view
        else
          window.show_logged_out
          navigation = window.logged_out_view
        end

        if navigation.navigation_view.find_page(name.to_s)
          navigation.navigation_view.pop_to_tag(name.to_s)
        else
          navigation.push(navigation.public_send("#{name}_page"))
        end

        pump
        page
      end

      # @returns [Gtk::Widget] the deepest page the navigation is showing.
      def page
        if window.auth_stack.visible_child_name == "logged-in"
          window.logged_in_view.navigation_view.visible_page
        else
          window.logged_out_view.navigation_view.visible_page
        end
      end

      # Runs the block with the window at this size, then puts it back as it was.
      # @parameter width [Integer] the width to take the window to.
      # @parameter height [Integer] the height to take the window to.
      # @returns [Object] whatever the block answered with.
      def resize(width, height)
        was = window.default_size

        window.set_default_size(width, height)
        window.present
        pump(timeout: 0.3)

        yield
      ensure
        window.set_default_size(*was)
        window.present
        pump(timeout: 0.3)
      end

      # @returns [Gtk::Widget, nil] the page's own Content, which is where a view keeps its state.
      def content = widgets.find { |widget| widget.class.name.to_s.end_with?("::Content") }

      # @returns [Array(Gtk::Widget)] every widget under `root`, itself included.
      def widgets(root = page)
        [].tap do |found|
          pending = [root].compact

          until pending.empty?
            widget = pending.shift
            found << widget
            child = widget.first_child

            while child
              pending << child
              child = child.next_sibling
            end
          end
        end
      end

      # The text a person would read on a widget, whatever carries it.
      # @returns [String, nil] the text, when it has any.
      def text_of(widget)
        %i[label title].filter_map do |reader|
          if widget.respond_to?(reader)
            value = widget.public_send(reader)

            if value.is_a?(String) && !value.empty?
              value.tr("_", "")
            end
          end
        end.first
      end

      # @returns [Array(String)] everything readable on the current page.
      def texts(root = page) = widgets(root).filter_map { |widget| text_of(widget) }

      # @returns [Gtk::Widget, nil] the first widget reading as `text`.
      def find(text, root = page)
        widgets(root).find { |widget| text_of(widget) == text }
      end

      # Presses whatever reads as `text`.
      # @returns [Gtk::Widget] the widget that was pressed.
      def click(text)
        widget = find(text) or raise _("No widget reads as %{text}") % { text: text.inspect }

        if widget.respond_to?(:emit_clicked)
          widget.emit_clicked
        else
          widget.activate
        end

        pump
        widget
      end

      # Types into the entry whose title reads as `title`.
      # @returns [Gtk::Widget] the entry that was typed into.
      def fill_in(title, with:)
        widget = find(title) or raise _("No field reads as %{title}") % { title: title.inspect }
        widget.text = with
        pump
        widget
      end

      # @returns [Symbol] whether the window is showing the signed-in or signed-out side.
      def showing
        if window.auth_stack.visible_child_name == "logged-in"
          :logged_in
        else
          :logged_out
        end
      end

      # @returns [PlaatFm::Shared::AccountManager] the accounts the application remembers.
      def accounts = application.account_manager
    end

    # `expect(page).to have_text("plaat.fm")`
    class HaveText
      def initialize(text)
        @text = text
      end

      def print(output)
        output.write("have text ")
        output.variable(@text)
      end

      def call(assertions, subject)
        assertions.nested(self, distinct: true) do |nested|
          nested.assert(Session.instance.texts(subject).include?(@text), "reads as #{@text.inspect}")
        end
      end
    end

    # `expect(window).to be_showing(:logged_in)`
    class BeShowing
      def initialize(side)
        @side = side
      end

      def print(output)
        output.write("be showing ")
        output.variable(@side)
      end

      def call(assertions, subject)
        assertions.nested(self, distinct: true) do |nested|
          nested.assert(Session.instance.showing == @side, "showing #{@side}")
        end
      end
    end

    def session = Session.instance

    def application = session.application

    def window = session.window

    def page = session.page

    def content = session.content

    def accounts = session.accounts

    def visit(name) = session.visit(name)

    def click(text) = session.click(text)

    def fill_in(title, with:) = session.fill_in(title, with: with)

    def find(text) = session.find(text)

    def texts = session.texts

    def resize(...) = session.resize(...)

    def pump(...) = session.pump(...)

    def wait(...) = session.wait(...)

    def have_text(text) = HaveText.new(text)

    def be_showing(side) = BeShowing.new(side)
  end
end

PlaatFmUi = Sus::Shared("plaat.fm ui") do
  include PlaatFm::UiTest
end
