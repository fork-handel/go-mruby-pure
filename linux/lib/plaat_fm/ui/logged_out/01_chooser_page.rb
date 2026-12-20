#!/usr/bin/env ruby
#
# chooser_page.rb
# Copyright (C) 2026 nathan <nathan@elitedesk>
#
# Distributed under terms of the MIT license.
#

module PlaatFm
  module Ui
    module LoggedOut
      class ChooserPage < Adwaita::NavigationPage

        def initialize(navigation_view)
          @navigation_view = navigation_view
          super(toolbar_view, _("Accounts"))
          self.tag = "chooser"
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

        def content = @content ||= ChooserPage::Content.new(@navigation_view)

        class Content < Adwaita::Bin
          LOGO_PATH = File.expand_path("../../../../data/plaatfm-logo.png", __dir__)

          def initialize(navigation_view)
            @navigation_view = navigation_view
            super()
            self.child = content_box

            show_server_page = lambda {
              page = @navigation_view.server_page
              @navigation_view.push(page)
            }

            sign_in_button.signal_connect("clicked") do |_button|
              show_server_page.call
            end

            use_different_row.signal_connect("activated") do |_button|
              show_server_page.call
            end
          end

          def content_box = @content_box ||= Gtk::Box.new(:vertical, 24).tap do |box|
            box.margin_top = 24
            box.margin_bottom = 24
            box.margin_start = 24
            box.margin_end = 24
            box.valign = :center
            box.vexpand = true
            box.append(logo_picture)
            box.append(nested_stack)
          end

          def logo_picture = @logo_picture ||= Gtk::Picture.new.tap do |picture|
            picture.paintable = logo_texture
            picture.content_fit = :scale_down
            picture.can_shrink = false
            picture.hexpand = false
            picture.halign = :center
          end

          def logo_texture = @logo_texture ||= Gdk::Texture.new(Gio::File.new_for_path(LOGO_PATH))
          def nested_stack = @nested_stack ||= Gtk::Stack.new.tap do |stack|
            stack.transition_type = :crossfade
            stack.vhomogeneous = false
            stack.add_named(sign_in_button, "sign-in")
            stack.add_named(accounts_clamp, "accounts")

            if accounts_list.store.n_items.positive?
              stack.visible_child_name = "accounts"
            else
              stack.visible_child_name = "sign-in"
            end
          end

          def sign_in_button = @sign_in_button ||= Gtk::Button.new.tap do |button|
            button.label = _("Sign in")
            button.halign = :center
            button.add_css_class("suggested-action")
            button.add_css_class("pill")
          end

          def accounts_clamp = @accounts_clamp ||= Adwaita::Clamp.new.tap do |clamp|
            clamp.maximum_size = 420
            clamp.child = accounts_box
          end

          def accounts_box = @accounts_box ||= Gtk::Box.new(:vertical, 18).tap do |box|
            box.append(accounts_list)
            box.append(accounts_actions_list)
          end

          def accounts_list         = @accounts_list         ||= AccountList.new
          def accounts_actions_list = @accounts_actions_list ||= Gtk::ListBox.new.tap do |list|
            list.selection_mode = :none
            list.add_css_class("boxed-list-separate")
            list.append(use_different_row)
          end

          def use_different_row = @use_different_row ||= Adwaita::ButtonRow.new.tap do |row|
            row.title = _("Sign into a different account")
            row.add_css_class("suggested-action")
          end
        end

        class AccountList < Gtk::ListBox
          AccountItem = GLib::Object.define(
            :id,
            :label,
            :server_url,
            :username
          )

          attr_reader :store

          def initialize
            super()

            self.selection_mode = :none
            self.add_css_class("boxed-list")

            @store = Gio::ListStore.new(AccountItem).tap do |store|
              Gio::Application.default.account_manager.accounts.each do |account|
                store.append(
                  AccountItem.new(
                    id: account.id.to_s,
                    label: account.username.to_s,
                    server_url: account.server_url.to_s,
                    username: account.username.to_s
                  )
                )
              end
            end

            bind_model(@store) do |account|
              AccountRow.new(account)
            end
          end
        end

        class AccountRow < Adwaita::ActionRow
          def initialize(account)
            super()

            @account = account.tap do |account|
              account.bind_property("label",      self, "title",    :sync_create)
              account.bind_property("server_url", self, "subtitle", :sync_create)
            end

            add_suffix(remove_button)
            add_suffix(select_button)

            remove_button.signal_connect("clicked") do |button|
              button.root.tap do |window|
                unless window.nil?
                  RemoveAccountDialog.new(account, parent.store).present(window)
                end
              end
            end

            select_button.signal_connect("clicked") do |_button|
              select_known_account
            end

            self.activatable_widget = select_button
            self.activatable = true
          end

          # Makes this the account in use and shows its session.
          # @returns [void]
          def select_known_account
            manager = Gio::Application.default.account_manager
            known = manager.find(server_url: @account.server_url, username: @account.username)

            if known
              manager.switch(known)
              root.show_logged_in
            end
          end

          def remove_button = @remove_button ||= Gtk::Button.new.tap do |button|
            button.icon_name = "user-trash-symbolic"
            button.tooltip_text = _("Remove account")
            button.valign = :center
            button.add_css_class("flat")
            button.add_css_class("destructive-action")
          end

          def select_button = @select_button ||= Gtk::Button.new.tap do |button|
            button.icon_name = "go-next-symbolic"
            button.tooltip_text = _("Use this account")
            button.valign = :center
            button.add_css_class("flat")
          end
        end

        class RemoveAccountDialog < Adwaita::AlertDialog
          def initialize(account, store)
            @account = account
            @store = store

            super(
              _("Remove Account?"),
              _("This will remove %{account} and delete its saved sign-in data from this device. Your account on the server will not be deleted.") % {
                account: account.label
              }
            )

            add_response("cancel", _("Cancel"))
            add_response("remove", _("Remove"))
            set_response_appearance("remove", Adwaita::ResponseAppearance::DESTRUCTIVE)
            set_default_response("cancel")
            set_close_response("cancel")

            signal_connect("response") do |_alert, response|
              if response == "remove"
                manager = Gio::Application.default.account_manager
                known = manager.find(server_url: @account.server_url, username: @account.username)

                # The account manager also forgets the host's certificate when no other account still uses it.
                if known
                  manager.forget(known)
                end

                found, position = @store.find(@account)

                if found
                  @store.remove(position)
                end
              end
            end
          end
        end
      end
    end
  end
end
