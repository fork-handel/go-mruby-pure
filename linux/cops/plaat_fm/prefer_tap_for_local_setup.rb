# frozen_string_literal: true

# rubocop:disable Nathank/CommentStructure
# Prefer wrapping variable construction and immediate setup in a `tap` block.
#
# @example
#   # bad
#   content_toolbar = Adwaita::ToolbarView.new
#   content_toolbar.add_top_bar(@toolbar)
#   content_toolbar.content = @tab_view
#
#   @button = Gtk::ToggleButton.new
#   @button.icon_name = "sidebar-show-symbolic"
#
#   # good
#   content_toolbar = Adwaita::ToolbarView.new.tap do |content_toolbar|
#     content_toolbar.add_top_bar(@toolbar)
#     content_toolbar.content = @tab_view
#   end
#
#   @button = Gtk::ToggleButton.new.tap do |button|
#     button.icon_name = "sidebar-show-symbolic"
#   end
# rubocop:enable Nathank/CommentStructure

require "rubocop/nathank/support/prism_source"

module RuboCop
  module Cop
    module PlaatFm
      class PreferTapForLocalSetup < ::RuboCop::Cop::Base
        include ::RuboCop::Nathank::PrismSource
        extend ::RuboCop::Cop::AutoCorrector

        MSG = "Prefer `tap` for configuring `%<name>s` after assignment."

        def on_new_investigation
          self.prism_each(::Prism::StatementsNode).each do |node|
            self.check_statements(node.body)
          end
        end

        private

          def check_statements(statements)
            index = 0

            while index < statements.size
              statement = statements[index]
              name = self.assigned_name(statement)

              if name.nil?
                index += 1
                next
              end

              followers = []
              cursor = index + 1

              while cursor < statements.size && self.setup_call_for?(statements[cursor], name)
                followers << statements[cursor]
                cursor += 1
              end

              if followers.any?
                range = self.offense_range(statement, followers.last)
                add_offense(range, message: format(MSG, name: name)) do |corrector|
                  corrector.replace(range, self.tap_source(statement, followers, name))
                end
                index = cursor
              else
                index += 1
              end
            end
          end

          def assigned_name(node)
            case node
            when ::Prism::LocalVariableWriteNode, ::Prism::InstanceVariableWriteNode
              if node.value.nil?
                nil
              else
                node.name
              end
            else
              nil
            end
          end

          def setup_call_for?(node, name)
            if node.is_a?(::Prism::CallNode)
              if node.receiver.is_a?(::Prism::LocalVariableReadNode) ||
                                  node.receiver.is_a?(::Prism::InstanceVariableReadNode)
                if node.receiver.name == name
                  if node.location.start_line == node.location.end_line
                    true
                  else
                    false
                  end
                else
                  false
                end
              else
                false
              end
            else
              false
            end
          end

          def block_param_name(name)
            name_str = name.to_s
            if name_str.start_with?("@")
              name_str.delete_prefix("@")
            else
              name_str
            end
          end

          def offense_range(first, last)
            Parser::Source::Range.new(
              processed_source.buffer,
              first.location.start_character_offset,
              last.location.end_character_offset
            )
          end

          def tap_source(assignment, followers, name)
            base_indent = " " * assignment.location.start_character_column
            inner_indent = base_indent + "  "
            param_name = self.block_param_name(name)

            rhs_source = self.prism_source(assignment.value)
            lines = [].tap do |lines|
              lines << "#{name} = #{rhs_source}.tap do |#{param_name}|"
            end

            followers.each do |call|
              call_source = self.prism_source(call)
              replaced = call_source.sub(/\A#{Regexp.escape(name.to_s)}\./, "#{param_name}.")
              lines << "#{inner_indent}#{replaced}"
            end

            lines << "#{base_indent}end"
            lines.join("\n")
          end
      end
    end
  end
end
