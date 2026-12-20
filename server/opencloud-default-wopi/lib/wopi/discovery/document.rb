# frozen_string_literal: true

# Vendored from ratalada's examples/wopi-client, which generates it from [MS-WOPI] section 6.
# Do not edit here: change it there and copy the file across.

require_relative "../discovery"

module Wopi
  module Discovery
    # Serialises a discovery document to the XML of section 6.
    #
    # @example
    #   Document.new(net_zones: [zone]).to_xml
    module Document
      # @parameter node [Dry::Struct] a discovery struct.
      # @parameter name [String] the element name to write it as.
      # @parameter depth [Integer] indentation level.
      # @returns [String] the element and everything under it.
      def self.element(node, name, depth = 0)
        pad = "  " * depth
        attributes = node.class::ATTRIBUTES.filter_map do |ruby, wire|
          value = node.respond_to?(ruby) ? node.public_send(ruby) : nil
          next if value.nil?

          %( #{wire}="#{escape(value.to_s)}")
        end

        children = node.class::ELEMENTS.flat_map do |(ruby, wire)|
          value = node.respond_to?(ruby) ? node.public_send(ruby) : nil

          Array(value).compact.map { |child| element(child, wire, depth + 1) }
        end

        return "#{pad}<#{name}#{attributes.join}/>" if children.empty?

        ["#{pad}<#{name}#{attributes.join}>", *children, "#{pad}</#{name}>"].join("\n")
      end

      # @parameter discovery [Wopi::Discovery::Root] the document root.
      # @returns [String] the whole document.
      def self.to_xml(discovery)
        [%(<?xml version="1.0" encoding="utf-8"?>), element(discovery, "wopi-discovery"), ""].join("\n")
      end

      # @parameter text [String] an attribute value.
      # @returns [String] it, safe inside double quotes.
      def self.escape(text)
        text
          .gsub("&", "&amp;")
          .gsub("<", "&lt;")
          .gsub(">", "&gt;")
          .gsub('"', "&quot;")
      end
    end
  end
end
