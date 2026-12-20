# frozen_string_literal: true

require "glib2"
require_relative "../../core_ext/kernel"
require_relative "../plaat_fm/shared/g_accessor"

module GLib
  class Object
    @glib_object_define_seq = 0

    class << self
      def define(*positional_properties, **properties, &block)
        specs = normalize_define_properties(positional_properties, properties)
        names = specs.keys.freeze

        klass = Class.new(self)

        # GAccessor.extended/type_register requires a named type, so register a unique generated GType before extending, and make the later type_register calls from GAccessor/GSignal harmless.
        @glib_object_define_seq += 1
        klass.type_register("GLibObjectDefine#{@glib_object_define_seq}")
        klass.define_singleton_method(:type_register) { |*_args| self }

        klass.extend(PlaatFm::Shared::GAccessor)

        # GAccessor extended already registered the GType, so stop GSignal registering it again.
        klass.instance_variable_set(:@g_signal_type_registered, true)
        klass.extend(PlaatFm::Shared::GSignal)

        klass.define_singleton_method(:members) { names }
        klass.define_method(:members) { names }

        defaults = {}
        specs.each do |name, spec|
          defaults[name] = spec[:default]
          klass.g_accessor(name, **spec)
        end
        defaults.freeze

        klass.define_method(:initialize) do |*args, **kwargs|
          super()

          if !args.empty? && !kwargs.empty?
            raise ArgumentError, _("wrong number of arguments (given %{given}, expected 0..%{expected} keywords or %{expected} positionals)") % { given: args.length + 1, expected: names.length }
          elsif !kwargs.empty?
            unknown = kwargs.keys - names
            unless unknown.empty?
              raise ArgumentError, _("unknown keywords: %{unknown}") % { unknown: unknown.map(&:inspect).join(", ") }
            end
            values = names.to_h do |name|
              if kwargs.key?(name)
                [name, kwargs[name]]
              else
                [name, defaults[name]]
              end
            end
          else
            unless args.length <= names.length
              raise ArgumentError, _("wrong number of arguments (given %{given}, expected 0..%{expected})") % { given: args.length, expected: names.length }
            end
            values = names.each_with_index.to_h do |name, index|
              if index < args.length
                [name, args[index]]
              else
                [name, defaults[name]]
              end
            end
          end

          values.each do |name, value|
            instance_variable_set(:"@#{name}", value)
          end
        end

        klass.define_method(:deconstruct) do
          names.map { |name| public_send(name) }
        end

        klass.define_method(:deconstruct_keys) do |keys|
          if keys.nil?
            selected = names
          else
            unless keys.is_a?(Array)
              raise TypeError, _("wrong argument type %{given} (expected Array or nil)") % { given: keys.class }
            end
            selected = names & keys
          end

          selected.to_h { |name| [name, public_send(name)] }
        end

        klass.define_method(:with) do |**changes|
          unknown = changes.keys - names
          unless unknown.empty?
            raise ArgumentError, _("unknown keywords: %{unknown}") % { unknown: unknown.map(&:inspect).join(", ") }
          end
          self.class.new(**names.to_h { |name| [name, public_send(name)] }.merge(changes))
        end

        klass.define_method(:==) do |other|
          other.is_a?(self.class) && names.all? { |name| public_send(name) == other.public_send(name) }
        end

        if block
          klass.class_eval(&block)
        end
        klass
      end

      private

        def normalize_define_properties(positional_properties, properties)
          {}.tap do |specs|
            positional_properties.each do |name|
              unless name.is_a?(Symbol) || name.is_a?(String)
                raise ArgumentError, _("property names must be symbols or strings")
              end
              specs[name.to_sym] = normalize_define_property_spec(:string)
            end

            properties.each do |name, type|
              specs[name.to_sym] = normalize_define_property_spec(type)
            end
          end
        end

        def normalize_define_property_spec(type)
          if type == :integer
            type = :int
          end

          { type: type }
        end
    end
  end
end
