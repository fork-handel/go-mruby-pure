#!/usr/bin/env ruby
#
# icons.rb
# Copyright (C) 2026 nathan <nathan@elitedesk>
#
# Distributed under terms of the MIT license.
#

module PlaatFm
  module Ui
    module LoggedIn
      module Icons
        NAMES = {
          "activity"         => "network-transmit-receive-symbolic",
          "align-justify"    => "view-list-compact-symbolic",
          "bell"             => "preferences-system-notifications-symbolic",
          "calendar"         => "x-office-calendar-symbolic",
          "calendar-clock"   => "x-office-calendar-symbolic",
          "check-check"      => "object-select-symbolic",
          "chevron-right"    => "go-next-symbolic",
          "circle-check-big" => "object-select-symbolic",
          "circle-play"      => "media-playback-start-symbolic",
          "cloud-off"        => "network-offline-symbolic",
          "contact"          => "x-office-address-book-symbolic",
          "copy"             => "edit-copy-symbolic",
          "dot"              => "media-record-symbolic",
          "download"         => "document-save-symbolic",
          "eye"              => "view-reveal-symbolic",
          "file-stack"       => "document-properties-symbolic",
          "file-text"        => "text-x-generic-symbolic",
          "filter"           => "funnel-symbolic",
          "folder"           => "folder-symbolic",
          "folder-open"      => "folder-symbolic",
          "git-branch"       => "document-open-recent-symbolic",
          "grid-2x2"         => "view-grid-symbolic",
          "history"          => "document-open-recent-symbolic",
          "house"            => "go-home-symbolic",
          "image"            => "image-x-generic-symbolic",
          "inbox"            => "mail-unread-symbolic",
          "info"             => "dialog-information-symbolic",
          "link"             => "insert-link-symbolic",
          "list"             => "view-list-symbolic",
          "lock"             => "changes-prevent-symbolic",
          "log-in"           => "system-log-out-symbolic",
          "log-out"          => "system-log-out-symbolic",
          "mail"             => "mail-unread-symbolic",
          "message-square"   => "user-available-symbolic",
          "music"            => "audio-x-generic-symbolic",
          "panel-left"       => "sidebar-show-symbolic",
          "pencil"           => "document-edit-symbolic",
          "pin"              => "view-pin-symbolic",
          "plus"             => "list-add-symbolic",
          "pointer"          => "input-mouse-symbolic",
          "puzzle"           => "application-x-addon-symbolic",
          "repeat-2"         => "media-playlist-repeat-symbolic",
          "rotate-ccw"       => "edit-undo-symbolic",
          "search"           => "edit-find-symbolic",
          "settings"         => "preferences-system-symbolic",
          "share-2"          => "emblem-shared-symbolic",
          "star"             => "starred-symbolic",
          "sun"              => "weather-clear-symbolic",
          "table"            => "view-list-symbolic",
          "tag"              => "view-list-symbolic",
          "tags"             => "user-bookmarks-symbolic",
          "trash-2"          => "user-trash-symbolic",
          "triangle-alert"   => "dialog-warning-symbolic",
          "user-plus"        => "contact-new-symbolic",
          "user-search"      => "system-search-symbolic",
          "users"            => "system-users-symbolic"
        }.freeze

        def self.[](name)
          NAMES[name.to_s] || passthrough(name)
        end

        def self.passthrough(name)
          if name.to_s.end_with?("-symbolic")
            name.to_s
          end
        end
      end
    end
  end
end
