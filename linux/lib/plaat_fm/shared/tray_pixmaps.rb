#!/usr/bin/env ruby
#
# tray_pixmaps.rb
# Copyright (C) 2026 nathan <nathan@elitedesk>
#
# Distributed under terms of the MIT license.
#

module PlaatFm
  module Shared
    TrayPixmaps = Data.define(:png_path) do
      def render_tray_pixmaps
        [16, 32].filter_map do |target|
          pixbuf = GdkPixbuf::Pixbuf.new(file: png_path, width: target * 4, height: target * 4, scale: true)
          pixbuf_bbox_crop_argb32(pixbuf)
        end
      end

      def pixbuf_bbox_crop_argb32(pixbuf)
        if (pixbuf.n_channels == 4 || pixbuf.n_channels == 3) && pixbuf.bits_per_sample == 8
          width = pixbuf.width
          height = pixbuf.height
          rowstride = pixbuf.rowstride
          channels = pixbuf.n_channels
          pixels = pixbuf.read_pixel_bytes.to_s.bytes
          alpha_threshold = 8
          min_x = width
          min_y = height
          max_x = -1
          max_y = -1
          height.times do |y|
            width.times do |x|
              index = (y * rowstride) + (x * channels)
              if channels == 4
                alpha = pixels[index + 3]
              else
                alpha = 255
              end
              if alpha >= alpha_threshold
                if x < min_x
                  min_x = x
                end
                if y < min_y
                  min_y = y
                end
                if x > max_x
                  max_x = x
                end
                if y > max_y
                  max_y = y
                end
              end
            end
          end

          unless max_x.negative?
            pad = 1
            x0 = [(min_x - pad), 0].max
            y0 = [(min_y - pad), 0].max
            x1 = [(max_x + pad + 1), width].min
            y1 = [(max_y + pad + 1), height].min
            crop_width = x1 - x0
            crop_height = y1 - y0
            side = [crop_width, crop_height].max
            offset_x = (side - crop_width) / 2
            offset_y = (side - crop_height) / 2
            data = Array.new(side * side * 4, 0)
            crop_height.times do |sy|
              crop_width.times do |sx|
                source_index = (((y0 + sy) * rowstride) + ((x0 + sx) * channels))
                dest_index = ((((offset_y + sy) * side) + (offset_x + sx)) * 4)
                if channels == 4
                  data[dest_index] = pixels[source_index + 3]
                else
                  data[dest_index] = 255
                end
                data[dest_index + 1] = pixels[source_index]
                data[dest_index + 2] = pixels[source_index + 1]
                data[dest_index + 3] = pixels[source_index + 2]
              end
            end
            [side, side, data]
          end
        end
      end
    end
  end
end
