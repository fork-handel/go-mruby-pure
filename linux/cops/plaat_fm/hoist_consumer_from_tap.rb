# frozen_string_literal: true

# rubocop:disable Nathank/CommentStructure
# Hoists a consumer call that takes the tap block parameter out of a tap block
# to wrap the tap expression, when the tap result is otherwise unused.
#
# @example
#   # bad
#   Actions::ToggleSidebar.new(self).tap do |action|
#     add_action(action)
#     split_view.bind_property("collapsed", action, "enabled", flags)
#   end
#
#   # good
#   add_action(Actions::ToggleSidebar.new(self).tap do |action|
#     split_view.bind_property("collapsed", action, "enabled", flags)
#   end)
# rubocop:enable Nathank/CommentStructure

require "rubocop/nathank/support/prism_source"

module RuboCop
  module Cop
    module PlaatFm
      class HoistConsumerFromTap < ::RuboCop::Cop::Base
        include ::RuboCop::Nathank::PrismSource
        extend ::RuboCop::Cop::AutoCorrector

        MSG = "Hoist `%<method>s` to wrap the tap expression."

        def on_new_investigation
          self.prism_each(::Prism::StatementsNode).each do |node|
            self.check_statements(node.body)
          end
        end

        private

          def check_statements(statements)
            statements.each do |statement|
              unless statement.is_a?(::Prism::CallNode)
                next
              end
              unless statement.name == :tap
                next
              end
              unless statement.block.is_a?(::Prism::BlockNode)
                next
              end
              unless statement.receiver
                next
              end

              param_name = self.tap_param_name(statement)
              unless param_name
                next
              end

              body = statement.block.body
              unless body.is_a?(::Prism::StatementsNode)
                next
              end

              consumer_index = body.body.index do |child|
                self.consumer_call?(child, param_name)
              end
              if consumer_index.nil?
                next
              end

              consumer = body.body[consumer_index]
              # Only hoist if consumer is a simple call like `add_action(param)` on implicit/self receiver
              unless consumer.receiver.nil?
                next
              end

              add_offense(self.prism_node_range(consumer), message: format(MSG, method: consumer.name)) do |corrector|
                self.autocorrect(corrector, statement, consumer, consumer_index)
              end
            end
          end

          def tap_param_name(tap_node)
            params = tap_node.block.parameters
            if params.is_a?(::Prism::BlockParametersNode)
              requireds = params.parameters&.requireds || []
              if requireds.size == 1
                param = requireds.first
                if param.is_a?(::Prism::RequiredParameterNode)
                  param.name
                else
                  nil
                end
              else
                nil
              end
            else
              nil
            end
          end

          def consumer_call?(node, param_name)
            if node.is_a?(::Prism::CallNode)
              args = node.arguments&.arguments || []
              if args.size == 1
                arg = args.first
                (arg.is_a?(::Prism::LocalVariableReadNode) || arg.is_a?(::Prism::InstanceVariableReadNode)) &&
                  arg.name == param_name
              else
                false
              end
            else
              false
            end
          end

          def autocorrect(corrector, tap_node, consumer, consumer_index)
            source = processed_source.buffer.source
            stmt_start = tap_node.location.start_character_offset
            stmt_end = tap_node.location.end_character_offset

            # Remove the consumer line from inside the block
            consumer_start = processed_source.buffer.line_range(consumer.location.start_line).begin_pos
            consumer_end = processed_source.buffer.line_range(consumer.location.end_line).end_pos
            if source[consumer_end] == "\n"
              consumer_end += 1
            end

            tap_source = source.byteslice(stmt_start, stmt_end - stmt_start)
            # remove consumer line from tap_source
            rel_start = consumer_start - stmt_start
            rel_end = consumer_end - stmt_start
            new_tap_source = tap_source.byteslice(0, rel_start).to_s + tap_source.byteslice(rel_end, tap_source.bytesize - rel_end).to_s

            indent = " " * tap_node.location.start_character_column
            consumer_name = consumer.name
            replacement = "#{consumer_name}(#{new_tap_source})"

            range = Parser::Source::Range.new(processed_source.buffer, stmt_start, stmt_end)
            corrector.replace(range, replacement)
          end
      end
    end
  end
end
