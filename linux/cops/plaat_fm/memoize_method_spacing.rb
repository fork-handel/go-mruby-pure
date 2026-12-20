# frozen_string_literal: true

# rubocop:disable Nathank/CommentStructure
# Enforces spacing around consecutive memoized `def name = @name ||= ...` methods.
# Only multiline memoized definitions may have a blank line below them.
#
# @example
#   # bad
#   def tab_view = @tab_view ||= Adwaita::TabView.new
#
#   def tab_overview = @tab_overview ||= Adwaita::TabOverview.new
#
#   # good
#   def tab_view = @tab_view ||= Adwaita::TabView.new
#   def tab_bar = @tab_bar ||= Adwaita::TabBar.new.tap do |tab_bar|
#     tab_bar.view = tab_view
#   end
#
#   def tab_overview = @tab_overview ||= Adwaita::TabOverview.new
#   def split_view = @split_view ||= Adwaita::OverlaySplitView.new
# rubocop:enable Nathank/CommentStructure

require "rubocop/nathank/support/prism_source"

module RuboCop
  module Cop
    module PlaatFm
      class MemoizeMethodSpacing < ::RuboCop::Cop::Base
        include ::RuboCop::Nathank::PrismSource
        extend ::RuboCop::Cop::AutoCorrector

        MSG = "Remove blank line after single-line memoized method."

        def on_new_investigation
          self.prism_each(::Prism::StatementsNode).each do |node|
            self.check_statements(node.body)
          end
        end

        private

          def check_statements(statements)
            statements.each_cons(2) do |current, following|
              unless self.memoized_def?(current)
                next
              end
              unless self.memoized_def?(following)
                next
              end
              unless current.location.start_line == current.location.end_line
                next
              end

              blank_lines = following.location.start_line - current.location.end_line - 1
              unless blank_lines.positive?
                next
              end

              range = self.blank_line_range(current, following)
              add_offense(range) do |corrector|
                corrector.remove(range)
              end
            end
          end

          def memoized_def?(node)
            if node.is_a?(::Prism::DefNode)
              if node.body.is_a?(::Prism::StatementsNode)
                if node.body.body.size == 1
                  expr = node.body.body.first
                  ivar_name = :"@#{node.name}"
                  case expr
                  when ::Prism::InstanceVariableOrWriteNode
                    expr.name == ivar_name
                  when ::Prism::OrNode
                    expr.left.is_a?(::Prism::InstanceVariableReadNode) && expr.left.name == ivar_name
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

          def blank_line_range(current, following)
            end_pos = processed_source.buffer.line_range(current.location.end_line).end_pos
            remove_start = end_pos
            if processed_source.buffer.source[remove_start] == "\n"
              remove_start += 1
            end
            remove_end = processed_source.buffer.line_range(following.location.start_line).begin_pos
            Parser::Source::Range.new(processed_source.buffer, remove_start, remove_end)
          end
      end
    end
  end
end
