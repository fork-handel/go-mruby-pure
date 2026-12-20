# frozen_string_literal: true

require_relative "transfer_row"

module PlaatFm
  module Ui
    module LoggedIn
      class TransferIndicator
        POLL_MSEC = 1000
        POPOVER_HEIGHT = 270

        def initialize
          @rows = {}
          @polling = false
          @source = nil
          @commands = method(:run_command)
        end

        def build
          bin.tap do
            bin.child = button

            button.child = summary
            button.popover = popover

            summary.append(summary_bar)
            summary.append(summary_label)

            popover.child = scroll
            scroll.child = list

            popover.signal_connect("closed") { prune_finished }

            start
            refresh
          end
        end

        def start
          if @source
            nil
          else
            @source = GLib::Timeout.add(POLL_MSEC) do
              refresh
              true
            end
          end
        end

        def stop
          if @source
            GLib::Source.remove(@source)
            @source = nil
          end
        end

        def bin
          @bin ||= Adwaita::Bin.new.tap do |b|
            b.visible = false
          end
        end

        private

          def refresh
            if @polling
              nil
            else
              @polling = true
              Thread.new do
                uploads = fetch_uploads
                GLib::Idle.add do
                  @polling = false
                  apply(uploads)
                  false
                end
              rescue StandardError => e
                Log.warning("Failed to refresh uploads: #{e.class}: #{e.message}")
                GLib::Idle.add do
                  @polling = false
                  false
                end
              end
            end
          end

          def fetch_uploads
            PlaatFm::Shared::Cloudfs.mounts.flat_map do |mount|
              name = mount[:name].to_s
              if name.empty?
                next []
              end

              response = PlaatFm::Shared::Cloudfs.uploads(name)
              Array(response["data"]).map { |item| [name, item] }
            rescue StandardError
              []
            end
          rescue StandardError
            []
          end

          def apply(uploads)
            seen = {}

            uploads.each do |mount, item|
              id = item["id"]
              rel = item["rel"].to_s
              key = "#{mount}:#{id}:#{rel}"
              seen[key] = true

              row = @rows[key]
              if row
                row.update(item)
              else
                row = TransferRow.new(key: key, mount: mount, item: item, commands: @commands)
                @rows[key] = row
                list.append(row.build)
              end
            end

            drop_missing(seen)
            update_summary
          end

          def drop_missing(seen)
            (@rows.keys - seen.keys).each do |key|
              row = @rows.delete(key)
              unless row
                next
              end

              parent = row.widget.parent
              if parent
                list.remove(parent)
              end
            end
          end

          def prune_finished
            @rows.select { |_key, row| !row.active? }.each_key do |key|
              row = @rows.delete(key)
              unless row
                next
              end

              parent = row.widget.parent
              if parent
                list.remove(parent)
              end
            end

            update_summary
          end

          def update_summary
            active = @rows.values.select(&:active?)
            bin.visible = !active.empty?

            if active.empty?
              summary_bar.fraction = 0.0
            else
              summary_bar.fraction = overall(active)
              if active.length == 1
                summary_label.label = active.first.name
              else
                summary_label.label = _("%{count} uploads") % { count: active.length }
              end
            end
          end

          def overall(active)
            if active.empty?
              0.0
            else
              active.sum(&:fraction) / active.length
            end
          end

          def run_command(action, mount, id)
            Thread.new do
              case action
              when :pause  then PlaatFm::Shared::Cloudfs.upload_pause(mount, id)
              when :resume then PlaatFm::Shared::Cloudfs.upload_resume(mount, id)
              when :cancel then PlaatFm::Shared::Cloudfs.upload_cancel(mount, id)
              end
              GLib::Idle.add { refresh; false }
            rescue StandardError => e
              Log.warning("Upload #{action} failed: #{e.class}: #{e.message}")
            end
          end

          def button
            @button ||= Gtk::MenuButton.new.tap do |btn|
              btn.add_css_class("flat")
              btn.tooltip_text = _("Show file transfers")
            end
          end

          def summary
            @summary ||= Gtk::Box.new(:horizontal, 9).tap do |box|
              box.hexpand = true
            end
          end

          def summary_bar
            @summary_bar ||= Gtk::ProgressBar.new.tap do |bar|
              bar.valign = :center
              bar.hexpand = true
              bar.width_request = 60
            end
          end

          def summary_label
            @summary_label ||= Gtk::Label.new("").tap do |label|
              label.ellipsize = :end
              label.xalign = 0
            end
          end

          def popover = @popover ||= Gtk::Popover.new
          def scroll
            @scroll ||= Gtk::ScrolledWindow.new.tap do |sw|
              sw.set_policy(:never, :automatic)
              sw.max_content_height = POPOVER_HEIGHT
              sw.propagate_natural_height = true
            end
          end

          def list
            @list ||= Gtk::ListBox.new.tap do |box|
              box.selection_mode = :none
              box.add_css_class("operations-list")
            end
          end
      end
    end
  end
end
