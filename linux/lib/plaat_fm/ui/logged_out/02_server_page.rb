#!/usr/bin/env ruby
#
# server_page.rb
# Copyright (C) 2026 nathan <nathan@elitedesk>
#
# Distributed under terms of the MIT license.
#

require "uri"

module PlaatFm
  module Ui
    module LoggedOut
      class ServerPage < Adwaita::NavigationPage
        def initialize(navigation_view)
          @navigation_view = navigation_view
          super(toolbar_view, _("Server"))
          self.tag = "server"
        end

        def toolbar_view = @toolbar_view ||= Adwaita::ToolbarView.new.tap do |toolbar_view|
          toolbar_view.add_top_bar(
            Adwaita::HeaderBar.new.tap do |header_bar|
              header_bar.show_title = false
            end
          )
          toolbar_view.content = window_handle
        end

        def window_handle = @window_handle ||= Gtk::WindowHandle.new.tap do |window_handle|
          window_handle.child = content_scroller
        end

        def content_scroller = @content_scroller ||= Gtk::ScrolledWindow.new.tap do |scrolled_window|
          scrolled_window.hscrollbar_policy = :never
          scrolled_window.vscrollbar_policy = :automatic
          scrolled_window.propagate_natural_height = true
          scrolled_window.child = content
        end

        def content = @content ||= ServerPage::Content.new(@navigation_view)

        class Content < Adwaita::Bin
          def initialize(navigation_view)
            @navigation_view = navigation_view
            super()
            self.child = content_box

            connect_row.signal_connect("activated") do
              connect_to_server
            end
          end

          def connect_to_server
            @navigation_view.push(@navigation_view.auth_page)
            @navigation_view.auth_machine.start(preferences_group.form_data.server_url)
          end

          def content_box = @content_box ||= Gtk::Box.new(:vertical, 24).tap do |box|
            box.margin_top = 24
            box.margin_bottom = 24
            box.margin_start = 24
            box.margin_end = 24
            box.valign = :center
            box.vexpand = true
            box.append(form_clamp)
          end

          def form_clamp = @form_clamp ||= Adwaita::Clamp.new.tap do |clamp|
            clamp.maximum_size = 420
            clamp.child = form_box
          end

          def form_box = @form_box ||= Gtk::Box.new(:vertical, 18).tap do |box|
            box.append(preferences_group)
            box.append(actions_list)
          end

          def preferences_group = @preferences_group ||= ServerForm.new(method(:connect_to_server))
          def actions_list      = @actions_list      ||= Gtk::ListBox.new.tap do |list|
            list.selection_mode = :none
            list.add_css_class("boxed-list-separate")
            list.append(connect_row)
          end

          def connect_row = @connect_row ||= Adwaita::ButtonRow.new.tap do |row|
            row.title = _("_Connect")
            row.use_underline = true
            row.add_css_class("suggested-action")

            preferences_group.form_data.bind_property("valid", row, "sensitive", :sync_create)
          end

          class ServerForm < Adwaita::PreferencesGroup
            ServerFormData = GLib::Object.define(:server_url, valid: :boolean) do
              # Whether the auth machine would accept this server: an http or https URL naming a host.
              # @returns [Boolean] whether the server URL can be used.
              def valid?
                url = server_url.to_s.strip
                uri = URI.parse(url) rescue nil

                if uri&.scheme.nil?
                  uri = URI.parse("https://#{url}") rescue nil
                end

                %w[http https].include?(uri&.scheme) && !uri.host.to_s.empty?
              end
            end

            attr_reader :form_data

            def initialize(on_submit)
              super()

              @on_submit = on_submit
              server_url = ""
              @form_data = ServerFormData.new(server_url: server_url, valid: false)

              add(server_row)
            end

            def server_row = @server_row ||= ServerRow.new(@form_data).tap do |row|
              row.signal_connect("changed") do |entry|
              end

              row.signal_connect("entry-activated") do |_entry|
                if @form_data.valid
                  @on_submit.call
                end
              end
            end
          end

          class ServerRow < Adwaita::EntryRow
            def initialize(form_data)
              super()

              @form_data = form_data.tap do |form_data|
                form_data.bind_property("server_url", self, "text", [:bidirectional, :sync_create])
              end

              self.title = _("Server URL")
              self.input_purpose = :url

              signal_connect("notify::text") do |_a, _b|
                @form_data.valid = @form_data.valid?

                if @form_data.valid || text.to_s.strip.empty?
                  remove_css_class("error")
                else
                  add_css_class("error")
                end
              end
            end
          end
        end
      end
    end
  end
end
