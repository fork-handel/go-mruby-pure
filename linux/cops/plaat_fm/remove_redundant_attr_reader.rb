# frozen_string_literal: true

# rubocop:disable Nathank/CommentStructure
# Removes `attr_reader`/`attr_writer`/`attr_accessor` entries that are
# redefined by an explicit method definition in the same scope.
#
# @example
#   # bad
#   attr_reader :foo
#
#   def foo = @foo ||= build_foo
#
#   # good
#   def foo = @foo ||= build_foo
# rubocop:enable Nathank/CommentStructure

require "rubocop/nathank/support/prism_source"

module RuboCop
  module Cop
    module PlaatFm
      class RemoveRedundantAttrReader < ::RuboCop::Cop::Base
        include ::RuboCop::Nathank::PrismSource
        extend ::RuboCop::Cop::AutoCorrector

        MSG = "Remove redundant `%<name>s` from `%<macro>s` (method is redefined)."

        ATTR_MACROS = %i[attr_reader attr_writer attr_accessor].freeze

        def on_new_investigation
          self.prism_each(::Prism::StatementsNode).each do |node|
            self.check_statements(node.body)
          end
        end

        private

          def check_statements(statements)
            defined_names = statements.filter_map do |statement|
              if statement.is_a?(::Prism::DefNode)
                statement.name
              end
            end.to_set

            statements.each do |statement|
              unless self.attr_macro?(statement)
                next
              end

              redundant = self.attr_names(statement).select { |name| defined_names.include?(name) }
              if redundant.empty?
                next
              end

              redundant.each do |name|
                add_offense(
                  self.symbol_range(statement, name),
                  message: format(MSG, name: name, macro: statement.name)
                ) do |corrector|
                  self.autocorrect(corrector, statement, redundant)
                end
              end
            end
          end

          def attr_macro?(node)
            node.is_a?(::Prism::CallNode) &&
              node.receiver.nil? &&
              ATTR_MACROS.include?(node.name) &&
              node.arguments &&
              node.arguments.arguments.any?
          end

          def attr_names(node)
            node.arguments.arguments.filter_map do |arg|
              if arg.is_a?(::Prism::SymbolNode)
                arg.unescaped.to_sym
              end
            end
          end

          def symbol_range(node, name)
            arg = node.arguments.arguments.find do |a|
              a.is_a?(::Prism::SymbolNode) && a.unescaped.to_sym == name
            end
            Parser::Source::Range.new(
              processed_source.buffer,
              arg.location.start_character_offset,
              arg.location.end_character_offset
            )
          end

          def autocorrect(corrector, node, redundant_names)
            keep = node.arguments.arguments.reject do |arg|
              arg.is_a?(::Prism::SymbolNode) && redundant_names.include?(arg.unescaped.to_sym)
            end

            if keep.empty?
              # remove the whole line including newline
              line = node.location.start_line
              line_range = processed_source.buffer.line_range(line)
              end_pos = line_range.end_pos
              if processed_source.buffer.source[end_pos] == "\n"
                end_pos += 1
              end
              range = Parser::Source::Range.new(processed_source.buffer, line_range.begin_pos, end_pos)
              corrector.remove(range)
            else
              # replace args list with remaining symbols
              args_range = Parser::Source::Range.new(
                processed_source.buffer,
                node.arguments.location.start_character_offset,
                node.arguments.location.end_character_offset
              )
              corrector.replace(args_range, keep.map { |a| self.prism_source(a) }.join(", "))
            end
          end
      end
    end
  end
end
