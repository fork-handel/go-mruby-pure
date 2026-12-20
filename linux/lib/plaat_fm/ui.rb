#!/usr/bin/env ruby
#
# ui.rb
# Copyright (C) 2026 nathan <nathan@elitedesk>
#
# Distributed under terms of the MIT license.
#
require "gtk4"
require "adwaita"
require "dbus"
require "glib2"
require "gettext"

require_relative "shared/g_accessor"
require_relative "shared/g_signal"
require_relative "shared/g_state_machine"

require_relative "../gio/simple_action"
require_relative "../glib/object"
require_relative "../http"

require_relative "shared/configuration"
require_relative "shared/startup_manager"
require_relative "shared/certificate_manager"
require_relative "shared/account_manager"
require_relative "shared/app_image"
require_relative "shared/cloud_provider"
require_relative "shared/dbus_menu"
require_relative "shared/tray_pixmaps"
require_relative "shared/log"

require_relative "ui/certificate_warning_dialog"
require_relative "shared/loopback_server"
require_relative "shared/auth_machine"
require_relative "shared/token_refresher"
require_relative "ui/logged_out/01_chooser_page"
require_relative "ui/logged_out/02_server_page"
require_relative "ui/logged_out/03_auth_page"
require_relative "ui/logged_out/04_success_page"
require_relative "ui/logged_out/main_navigation_view"
require_relative "ui/logged_in/icons"
require_relative "ui/logged_in/nodes"
require_relative "ui/logged_in/slot"
require_relative "ui/logged_in/01_main_page"
require_relative "ui/logged_in/02_content_page"
require_relative "ui/logged_in/tab_context_menu"
require_relative "ui/logged_in/transfer_row"
require_relative "ui/logged_in/transfer_indicator"
require_relative "ui/logged_in/sidebar"
require_relative "ui/logged_in/web_view"
require_relative "ui/logged_in/connection_view"
require_relative "ui/logged_in/details"
require_relative "ui/logged_in/main_navigation_view"
require_relative "ui/dbus/menu"
require_relative "ui/dbus/status_notifier_item"
require_relative "ui/dbus/tray"
require_relative "ui/window"
require_relative "ui/application"

require_relative "../../core_ext/kernel"

module PlaatFm
  module Ui
  end
end
