# frozen_string_literal: true

# rubocop:disable Nathank/CommentStructure
# Aligns `=`, and `||=` in consecutive memoized method definitions
# (`def name = @name ||= ...`) that are not separated by blank lines.
#
# @example
#   # bad
#   def tab_view = @tab_view ||= Adwaita::TabView.new
#   def toolbar = @toolbar ||= ContentHeader.new
#
#   # good
#   def tab_view = @tab_view ||= Adwaita::TabView.new
#   def toolbar  = @toolbar  ||= ContentHeader.new
# rubocop:enable Nathank/CommentStructure

require "rubocop/nathank/support/prism_source"

module RuboCop
  module Cop
    module PlaatFm
      class MemoizeMethodAlignment < ::RuboCop::Cop::Base
        include ::RuboCop::Nathank::PrismSource
        extend ::RuboCop::Cop::AutoCorrector

        MSG = "Align memoized method `=`, and `||=` with adjacent memoized methods."

        def on_new_investigation
          self.prism_each(::Prism::StatementsNode).each do |node|
            self.check_statements(node.body)
          end
        end

        private

          def check_statements(statements)
            groups = []
            current = []

            statements.each do |statement|
              if self.memoized_def?(statement)
                if current.empty? || self.adjacent?(current.last, statement)
                  current << statement
                else
                  groups << current
                  current = [statement]
                end
              else
                unless current.empty?
                  groups << current
                end
                current = []
              end
            end
            unless current.empty?
              groups << current
            end

            groups.each do |group|
              if group.size >= 1
                self.check_group(group)
              end
            end
          end

          def adjacent?(previous, current)
            current.location.start_line - previous.location.end_line == 1
          end

          def memoized_def?(node)
            if node.is_a?(::Prism::DefNode)
              if node.equal_loc
                if node.body.is_a?(::Prism::StatementsNode)
                  if node.body.body.size == 1
                    expr = node.body.body.first
                    if expr.is_a?(::Prism::InstanceVariableOrWriteNode)
                      expr.name == :"@#{node.name}"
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
            else
              false
            end
          end

          def check_group(group)
            targets = self.targets(group)

            group.each do |node|
              if self.aligned?(node, targets)
                next
              end

              range = self.line_range(node.location.start_line)
              add_offense(range) do |corrector|
                corrector.replace(range, self.aligned_source(node, targets))
              end
            end
          end

          def targets(group)
            eq = group.map { |node| self.ideal_eq_column(node) }.max
            or_eq = group.map { |node| self.ideal_or_eq_column(node, eq) }.max
            { eq: eq, or_eq: or_eq }
          end

          def eq_column(node)
            node.equal_loc.start_character_column
          end

          def ideal_eq_column(node)
            # "  def " (indent + 4) + name + " " => = position
            node.location.start_character_column + 4 + node.name.to_s.length + 1
          end

          def ideal_or_eq_column(node, eq_target)
            expr = node.body.body.first
            # " = " + ivar + " " => ||= position after aligned =
            eq_target + 2 + expr.name.to_s.length + 1
          end

          def aligned?(node, targets)
            self.eq_column(node) == targets[:eq] &&
              node.body.body.first.operator_loc.start_character_column == targets[:or_eq]
          end

          def aligned_source(node, targets)
            line = self.source_line(node.location.start_line)
            expr = node.body.body.first

            indent = " " * node.location.start_character_column
            name = node.name.to_s
            ivar = expr.name.to_s

            # portion of line starting at value expression
            value_start = expr.value.location.start_character_column
            rest = line[value_start..]

            name_col = node.location.start_character_column + 4 # after "def "
            eq_pad = [targets[:eq] - (name_col + name.length), 1].max
            before_or = +"#{indent}def #{name}#{" " * eq_pad}= #{ivar} "
            or_pad = [targets[:or_eq] - before_or.length, 0].max
            "#{before_or}#{" " * or_pad}||= #{rest}"
          end

          def source_line(line_number)
            processed_source.buffer.source_line(line_number)
          end

          def line_range(line_number)
            Parser::Source::Range.new(
              processed_source.buffer,
              processed_source.buffer.line_range(line_number).begin_pos,
              processed_source.buffer.line_range(line_number).end_pos
            )
          end
      end
    end
  end
end
