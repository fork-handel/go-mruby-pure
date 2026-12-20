# frozen_string_literal: true

module PlaatFm
  module Ui
    module LoggedIn
      class TransferRow
        PAUSE_ICON  = "media-playback-pause-symbolic"
        RESUME_ICON = "media-playback-start-symbolic"

        UNITS = %w[B kB MB GB TB].freeze
        attr_reader :key

        def initialize(key:, mount:, item:, commands:)
          @key = key
          @mount = mount
          @item = item
          @commands = commands
        end

        def name = File.basename(@item["rel"].to_s)
        def state = @item["state"].to_s
        def sent  = @item["bytes_sent"].to_i
        def total = @item["bytes_total"].to_i

        def fraction
          if total.positive?
            [[sent.to_f / total, 0.0].max, 1.0].min
          else
            0.0
          end
        end

        def paused?    = state == "Paused"
        def done?      = state == "Done"
        def cancelled? = state == "Canceled"
        def failed?    = state == "Failed"
        def active?    = %w[Queued Running Paused].include?(state)

        def widget = grid

        def update(item)
          @item = item
          status_label.label = name
          progress_bar.fraction = fraction
          details_label.label = details

          paused = paused?
          if paused
            pause_button.icon_name = RESUME_ICON
            pause_button.tooltip_text = _("Resume")
          else
            pause_button.icon_name = PAUSE_ICON
            pause_button.tooltip_text = _("Pause")
          end

          buttons.sensitive = active?
        end

        def build
          grid.tap do |g|
            g.attach(status_label,  0,  0,   1,     1)
            g.attach(progress_bar,  0,  1,   1,     1)
            g.attach(details_label, 0,  2,   1,     1)
            g.attach(buttons,       1,  0,   1,     3)

            buttons.tap do |box|
              box.append(pause_button)
              box.append(cancel_button)

              pause_button.signal_connect("clicked") do
                if paused?
                  @commands.call(:resume, @mount, @item["id"])
                else
                  @commands.call(:pause, @mount, @item["id"])
                end
              end

              cancel_button.signal_connect("clicked") do
                @commands.call(:cancel, @mount, @item["id"])
              end
            end

            update(@item)
          end
        end

        private

          def details
            if cancelled?
              _("Cancelled")
            elsif failed?
              _("Failed: %{error}") % { error: @item["error"].to_s }
            elsif done?
              _("%{size} uploaded") % { size: bytes(total) }
            elsif paused?
              _("Paused at %{sent} of %{total}") % { sent: bytes(sent), total: bytes(total) }
            else
              _("%{sent} of %{total}") % { sent: bytes(sent), total: bytes(total) }
            end
          end


          def bytes(count)
            count = count.to_i
            scale = (0...UNITS.length).find { |power| count.to_f / (1000**power) < 1000 } || UNITS.length - 1
            if scale.zero?
              "#{count} B"
            else
              format("%.1f %s", count.to_f / (1000**scale), UNITS[scale])
            end
          end

          def grid
            @grid ||= Gtk::Grid.new.tap do |g|
              g.margin_start = 6
              g.margin_end = 6
              g.margin_top = 6
              g.margin_bottom = 6
              g.column_spacing = 12
            end
          end

          def status_label
            @status_label ||= Gtk::Label.new("").tap do |label|
              label.width_request = 300
              label.margin_bottom = 6
              label.hexpand = true
              label.ellipsize = :middle
              label.max_width_chars = 40
              label.xalign = 0
            end
          end

          def progress_bar
            @progress_bar ||= Gtk::ProgressBar.new.tap do |bar|
              bar.valign = :center
              bar.margin_bottom = 4
              bar.hexpand = true
            end
          end

          def details_label
            @details_label ||= Gtk::Label.new("").tap do |label|
              label.wrap = true
              label.ellipsize = :end
              label.xalign = 0
              label.add_css_class("dimmed")
              label.add_css_class("numeric")
            end
          end

          def buttons
            @buttons ||= Gtk::Box.new(:horizontal, 6).tap do |box|
              box.valign = :center
              box.margin_start = 12
            end
          end

          def pause_button
            @pause_button ||= Gtk::Button.new.tap do |btn|
              btn.icon_name = PAUSE_ICON
              btn.valign = :center
              btn.add_css_class("circular")
            end
          end

          def cancel_button
            @cancel_button ||= Gtk::Button.new.tap do |btn|
              btn.icon_name = "process-stop-symbolic"
              btn.tooltip_text = _("Cancel")
              btn.valign = :center
              btn.add_css_class("circular")
            end
          end
      end
    end
  end
end
