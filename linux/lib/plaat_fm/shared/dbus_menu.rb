#!/usr/bin/env ruby
#
# dbus_menu.rb
# Copyright (C) 2026 nathan <nathan@elitedesk>
#
# Distributed under terms of the MIT license.
#
require 'dbus'
require 'docile'

# Builds com.canonical.dbusmenu layout trees for ksni menus.
module PlaatFm
  module Shared
    class DBusMenu
      LAYOUT = "(ia{sv}av)"

      # Keyword => property name, signature, default. A property equal to its default never reaches the wire.
      PROPERTIES = {
        type: ["type", "s", "standard"],
        label: ["label", "s", ""],
        enabled: ["enabled", "b", true],
        visible: ["visible", "b", true],
        icon_name: ["icon-name", "s", ""],
        icon_data: ["icon-data", "ay", []],
        shortcut: ["shortcut", "aas", []],
        toggle_type: ["toggle-type", "s", ""],
        toggle_state: ["toggle-state", "i", -1],
        disposition: ["disposition", "s", "normal"],
      }.freeze

      CHILDREN_DISPLAY = "children-display"
      ON = 1
      OFF = 0

      # Shared with nested builders, so the flat lookups see the whole tree.
      Registry = Struct.new(:last_id, :nodes, :handlers) do
        def next_id = (self.last_id += 1)
      end

      Node = Struct.new(:properties, :children)

      # Builds a menu from the given block.
      #
      # @parameter block [Proc] the menu definition block.
      # @returns [DBusMenu] the built menu.
      def self.build(&block) = new.tap { |menu| Docile.dsl_eval(menu, &block) }

      def initialize(registry = Registry.new(0, {0 => Node.new({}, [])}, {}), parent = 0)
        @registry = registry
        @parent = parent
      end

      def item(label, **properties, &activate)
        node(label: label, **properties, &activate)
      end

      def separator
        node(type: :separator)
      end

      def checkmark(label, checked:, **properties, &activate)
        if checked
          state = ON
        else
          state = OFF
        end

        node(label: label, toggle_type: :checkmark, toggle_state: state, **properties, &activate)
      end

      # A submenu's block holds children rather than a callback, as ksni's SubMenu has no activate.
      #
      # @parameter label [String] the submenu label.
      # @parameter properties [Hash] additional item properties.
      # @parameter block [Proc] the submenu definition block.
      # @returns [Integer] the submenu item id.
      def submenu(label, **properties, &block)
        node(label: label, **properties).tap do |id|
          Docile.dsl_eval(DBusMenu.new(@registry, id), &block)
        end
      end

      # Options are labels or hashes of item properties; the block is handed the option's index, not its menu id.
      #
      # @parameter options [Array] the radio options.
      # @parameter selected [Integer] the selected option index.
      # @parameter select [Proc] the selection callback.
      # @returns [Array<Integer>] the created item ids.
      def radio_group(options, selected:, &select)
        options.each_with_index.map do |option, index|
          node(**radio_properties(option, index, selected)) { select&.call(index) }
        end
      end

      def handlers = @registry.handlers

      # recursion_depth is the host's: negative means the whole tree, zero just the parent, n that many levels.
      #
      # @parameter revision [Integer] the layout revision.
      # @parameter parent_id [Integer] the root item id.
      # @parameter recursion_depth [Integer] the traversal depth.
      # @parameter filter [Array<String>] the requested property names.
      # @returns [Array] the DBus menu layout tuple.
      def layout(revision = 0, parent_id = 0, recursion_depth = -1, filter = [])
        [revision, tree(parent_id, recursion_depth, filter)]
      end

      # a(ia{sv}) for GetGroupProperties; an empty id list means every item.
      #
      # @parameter ids [Array<Integer>] the requested item ids.
      # @parameter filter [Array<String>] the requested property names.
      # @returns [Array] the grouped item properties.
      def group_properties(ids = [], filter = [])
        @registry.nodes.filter_map do |id, _node|
          if !id.zero? && (ids.empty? || ids.include?(id))
            [id, properties_of(id, filter)]
          end
        end
      end

      def property(id, name) = properties_of(id, [name])[name]

      def ids = @registry.nodes.keys

      private

        def node(**properties, &activate)
          @registry.next_id.tap do |id|
            @registry.nodes[id] = Node.new(properties, [])
            @registry.nodes.fetch(@parent).children << id
            if activate
              @registry.handlers[id] = activate
            end
          end
        end

        def radio_properties(option, index, selected)
          if option.is_a?(Hash)
            properties = option
          else
            properties = {label: option}
          end
          if index == selected
            state = ON
          else
            state = OFF
          end

          properties.merge(toggle_type: :radio, toggle_state: state)
        end

        # The root takes its type from the method signature, so it stays a plain Array; children are wrapped.
        #
        # @parameter id [Integer] the item id.
        # @parameter depth [Integer] the remaining traversal depth.
        # @parameter filter [Array<String>] the requested property names.
        # @returns [Array] the serialized layout node.
        def tree(id, depth, filter)
          if depth.zero?
            children = []
          else
            children = @registry.nodes.fetch(id).children
          end
          [id, properties_of(id, filter), children.map { |child| DBus.variant(LAYOUT, tree(child, depth - 1, filter)) }]
        end

        def properties_of(id, filter)
          node = @registry.nodes.fetch(id)
          properties = node.properties.filter_map { |keyword, value| serialize(keyword, value, filter) }.to_h
          if node.children.any? && wanted?(CHILDREN_DISPLAY, filter)
            properties[CHILDREN_DISPLAY] = DBus.variant("s", "submenu")
          end
          properties
        end

        def serialize(keyword, value, filter)
          name, signature, default = PROPERTIES.fetch(keyword)
          value = normalize(value, signature)
          if wanted?(name, filter) && value != default
            [name, DBus.variant(signature, value)]
          end
        end

        # ruby-dbus builds an `ay` from anything answering #map, so a String of bytes is spelled out here.
        #
        # @parameter value [Object] the property value.
        # @parameter signature [String] the DBus type signature.
        # @returns [Object] the normalized value.
        def normalize(value, signature)
          case value
          when Symbol
            value.to_s
          when String
            if signature == "ay"
              value.bytes
            else
              value
            end
          else
            value
          end
        end

        def wanted?(name, filter) = filter.empty? || filter.include?(name)
    end
  end
end
