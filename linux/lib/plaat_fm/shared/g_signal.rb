#!/usr/bin/env ruby
#
# g_signal.rb
# Copyright (C) 2026 nathan <nathan@elitedesk>
#
# Distributed under terms of the MIT license.
#
# rubocop:disable Nathank/CommentStructure
require "glib2"

module PlaatFm
  module Shared
    module GSignal
      def self.extended(base)
        if base.respond_to?(:type_register) && !base.instance_variable_get(:@g_signal_type_registered)
          base.type_register
        end
        base.instance_variable_set(:@g_signal_type_registered, true)
      rescue
        # best effort
      end

      # Define a GObject signal.
      # Example: g_signal "changed", detailed: true, param_types: [String]
      def g_signal(name, detailed: false, run_first: true, run_last: false, run_cleanup: false, param_types: [], return_type: nil)
        flags = nil
        if run_first
          flags = GLib::Signal::RUN_FIRST
        end
        if detailed
          if flags
            flags = (flags | GLib::Signal::DETAILED)
          else
            flags = GLib::Signal::DETAILED
          end
        end
        if run_last
          if flags
            flags = (flags | GLib::Signal::RUN_LAST)
          else
            flags = GLib::Signal::RUN_LAST
          end
        end
        if run_cleanup
          if flags
            flags = (flags | GLib::Signal::RUN_CLEANUP)
          else
            flags = GLib::Signal::RUN_CLEANUP
          end
        end
        if flags.nil?
          flags = 0
        end
        accumulator = nil
        rt = return_type
        if param_types.nil? || param_types.empty?
          signal_new(name.to_s, flags, accumulator, rt)
        elsif param_types.length == 1
          signal_new(name.to_s, flags, accumulator, rt, param_types.first)
        else
          signal_new(name.to_s, flags, accumulator, rt, *param_types)
        end
      end
    end
  end
end