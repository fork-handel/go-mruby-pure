# frozen_string_literal: true

# rubocop:disable Nathank/CommentStructure
# Released under the Apache License, Version 2.0.
# Copyright, 2026, by General Intelligence Systems.

# Aligns arguments of consecutive identical function calls.
#
# @example
#   set_accels_for_action("app.new-window", ["<Primary>n"])        # NO
#   set_accels_for_action("app.clone-window", ["<Primary><Shift>n"]) # NO
#
# @example
#   set_accels_for_action("app.new-window",   ["<Primary>n"])        # YES
#   set_accels_for_action("app.clone-window", ["<Primary><Shift>n"]) # YES
# rubocop:enable Nathank/CommentStructure

require "rubocop/nathank/support/prism_source"

module RuboCop
  module Cop
    module PlaatFm
      class AlignConsecutiveCallArguments < ::RuboCop::Cop::Base
        include ::RuboCop::Nathank::PrismSource
        extend ::RuboCop::Cop::AutoCorrector

        MSG = "Align arguments with the other consecutive calls to `%<name>s`."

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
              if self.alignable_call?(statement)
                if current.empty? || self.consecutive_same_call?(current.last, statement)
                  current << statement
                else
                  groups << current
                  current = [statement]
                end
              else
                groups << current
                current = []
              end
            end
            groups << current

            groups.each do |group|
              if group.size >= 2
                self.check_group(group)
              end
            end
          end

          def alignable_call?(node)
            if !node.is_a?(::Prism::CallNode)
              false
            else
              arguments = node.arguments
              if arguments.nil? || arguments.arguments.empty?
                false
              elsif node.opening_loc.nil? || node.closing_loc.nil?
                false
              elsif node.location.start_line != node.location.end_line
                false
              else
                arguments.arguments.none? { |argument| self.prism_heredoc?(argument) }
              end
            end
          end

          def consecutive_same_call?(previous, current)
            previous.location.start_line + 1 == current.location.start_line &&
              self.call_signature(previous) == self.call_signature(current)
          end

        # Calls are "identical" for alignment when receiver, name, and argument count match.
          def call_signature(node)
            [
              self.receiver_source(node),
              node.name,
              node.arguments.arguments.size,
            ]
          end

          def receiver_source(node)
            receiver = node.receiver
            if receiver.nil?
              nil
            else
              self.prism_source(receiver)
            end
          end

          def check_group(group)
            argument_count = group.first.arguments.arguments.size
            targets = (0...argument_count).map do |index|
              group.map { |call| self.argument_start_column(call, index) }.max
            end

            group.each do |call|
              deltas = (0...argument_count).map do |index|
                targets[index] - self.argument_start_column(call, index)
              end

              if deltas.all?(&:zero?)
                next
              end

              range = self.prism_node_range(call)
              add_offense(range, message: format(MSG, name: call.name)) do |corrector|
                corrector.replace(range, self.aligned_call_source(call, targets))
              end
            end
          end

          def argument_start_column(call, index)
            self.prism_column(call.arguments.arguments[index])
          end

        # Rebuild the call with spaces inserted so each argument starts at its target column.
          def aligned_call_source(call, targets)
            cursor = call.location.start_character_offset

            (+"").tap do |source|
              call.arguments.arguments.each_with_index do |argument, index|
                argument_start = argument.location.start_character_offset
                padding = targets[index] - self.argument_start_column(call, index)

                source << self.slice_offsets(cursor, argument_start)
                if padding.positive?
                  source << (" " * padding)
                end

                cursor = argument_start
              end

              source << self.slice_offsets(cursor, call.location.end_character_offset)
            end
          end

          def slice_offsets(from_offset, to_offset)
            processed_source.buffer.source.byteslice(from_offset, to_offset - from_offset).to_s
          end
      end
    end
  end
end
