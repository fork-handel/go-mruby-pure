#!/usr/bin/env ruby
#
# g_accessor.rb
# Copyright (C) 2026 nathan <nathan@elitedesk>
#
# Distributed under terms of the MIT license.
#
require 'glib2'
require_relative "../../../core_ext/kernel"

module PlaatFm
  module Shared
    module GAccessor
      def self.extended(base)
        base.type_register
      end

      def g_reader(name, type:, default: nil, **opts)
        prop_name = name.to_s.tr("_", "-")
        ensure_g_property(prop_name, type: type, default: default, readable: true, writable: false, **opts)
        define_g_reader(name, default)
      end

      def g_writer(name, type:, default: nil, **opts, &block)
        prop_name = name.to_s.tr("_", "-")
        ensure_g_property(prop_name, type: type, default: default, readable: false, writable: true, **opts)
        define_g_writer(name, prop_name, default, &block)
      end

      def g_accessor(name, type:, default: nil, **opts, &block)
        prop_name = name.to_s.tr("_", "-")
        ensure_g_property(prop_name, type: type, default: default, readable: true, writable: true, **opts)
        define_g_reader(name, default)
        define_g_writer(name, prop_name, default, &block)
      end

      private

        def ensure_g_property(prop_name, type:, default:, readable:, writable:, **opts)
          @g_property_flags ||= {}
          flags = 0
          if readable
            flags |= GLib::Param::READABLE
          end
          if writable
            flags |= GLib::Param::WRITABLE
          end
          if @g_property_flags[prop_name].nil?
            @g_property_flags[prop_name] = flags
            install_property(build_g_param(prop_name, type: type, default: default, flags: flags, **opts))
          end
        end

        def build_g_param(prop_name, type:, default:, flags:, **opts)
          nick = opts[:nick] || prop_name.tr("-", " ").capitalize
          blurb = opts[:blurb] || nick

          case type
          when :boolean
            GLib::Param::Boolean.new(prop_name, nick, blurb, !!default, flags)
          when :int
            min = opts.fetch(:min, 0)
            max = opts.fetch(:max, 2**31 - 1)
            GLib::Param::Int.new(prop_name, nick, blurb, min, max, default || 0, flags)
          when :string
            GLib::Param::String.new(prop_name, nick, blurb, default, flags)
          else
            raise ArgumentError, _("Unsupported g property type: %{type}") % { type: type }
          end
        end

        def define_g_reader(name, default)
          ivar = :"@#{name}"
          define_method(name) do
            if instance_variables.include?(ivar)
              instance_variable_get(ivar)
            else
              default
            end
          end
        end

        def define_g_writer(name, prop_name, default, &block)
          ivar = :"@#{name}"
          define_method(:"#{name}=") do |value|
            unless send(name) == value
              instance_variable_set(ivar, value)
              if block
                instance_exec(value, &block)
              end
              notify(prop_name)
            end
            value
          end
        end
    end
  end
end
