# frozen_string_literal: true

# rubocop:disable Nathank/CommentStructure
# Converts widget/component instance-variable constructor assignments in `initialize`
# into memoized methods.
#
# @example
#   # bad
#   class Window < Adwaita::ApplicationWindow
#     def initialize(app)
#       super(app)
#       @tab_view = Adwaita::TabView.new
#       use(@tab_view)
#     end
#   end
#
#   # good
#   class Window < Adwaita::ApplicationWindow
#     def tab_view = @tab_view ||= Adwaita::TabView.new
#
#     def initialize(app)
#       super(app)
#       use(tab_view)
#     end
#   end
# rubocop:enable Nathank/CommentStructure

require "rubocop/nathank/support/prism_source"

module RuboCop
  module Cop
    module PlaatFm
      class MemoizeWidgetIvars < ::RuboCop::Cop::Base
        include ::RuboCop::Nathank::PrismSource
        extend ::RuboCop::Cop::AutoCorrector

        MSG = "Prefer a memoized method for `%<ivar>s`."

        def on_new_investigation
          self.prism_each(::Prism::ClassNode).each do |class_node|
            self.check_class(class_node)
          end
        end

        private

          def check_class(class_node)
            body = class_node.body
            if body.is_a?(::Prism::StatementsNode)
              initialize_node = body.body.find do |node|
                node.is_a?(::Prism::DefNode) && node.name == :initialize
              end
              if initialize_node
                if initialize_node.body.is_a?(::Prism::StatementsNode)
                  candidates = initialize_node.body.body.filter_map do |statement|
                    self.candidate_assignment(statement)
                  end
                  if candidates.empty?
                    nil
                  else
                    candidate = candidates.first
                    add_offense(self.prism_node_range(candidate[:node]), message: format(MSG, ivar: candidate[:ivar])) do |corrector|
                      self.autocorrect(corrector, class_node, initialize_node, candidate)
                    end
                  end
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

          def candidate_assignment(statement)
            if statement.is_a?(::Prism::InstanceVariableWriteNode) ||
                              statement.is_a?(::Prism::LocalVariableWriteNode)
              if statement.value.nil?
                nil
              elsif self.widget_constructor?(statement.value)
                name = statement.name.to_s
                if name.start_with?("@")
                  ivar = name
                else
                  ivar = "@#{name}"
                end
                method = name.delete_prefix("@")
                { node: statement, ivar: ivar, method: method, value: statement.value }
              else
                nil
              end
            else
              nil
            end
          end

          def widget_constructor?(node)
            current = node
            # Allow trailing .tap { ... } / .tap do ... end
            if current.is_a?(::Prism::CallNode) && current.name == :tap && current.block
              current = current.receiver
            end
            if current.is_a?(::Prism::CallNode)
              if current.name == :new
                receiver = current.receiver
                if receiver.is_a?(::Prism::ConstantReadNode) || receiver.is_a?(::Prism::ConstantPathNode)
                  if self.action_constructor?(receiver)
                    false
                  else
                    self.widget_receiver?(receiver)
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

          def widget_receiver?(receiver)
            self.prism_source(receiver).match?(/\A(?:Gtk|Adw|Adwaita|WebKit|WebKit2|WebKitGtk|Gsk|GtkSource)::/)
          end

          def action_constructor?(receiver)
            source = self.prism_source(receiver)
            source.include?("::Actions::") || source.start_with?("Actions::")
          end

          def autocorrect(corrector, class_node, initialize_node, candidate)
            method_name = candidate[:method]
            ivar = candidate[:ivar]
            indent = " " * initialize_node.location.start_character_column

            # Insert memoized method before initialize
            value_source = self.prism_source(candidate[:value])
            method_def = "def #{method_name} = #{ivar} ||= #{value_source}\n\n#{indent}"
            insert_pos = initialize_node.location.start_character_offset
            corrector.insert_before(
              Parser::Source::Range.new(processed_source.buffer, insert_pos, insert_pos),
              method_def
            )

            # Remove assignment statement (including its whole line)
            stmt = candidate[:node]
            line_start = processed_source.buffer.line_range(stmt.location.start_line).begin_pos
            line_end = processed_source.buffer.line_range(stmt.location.end_line).end_pos
            if processed_source.buffer.source[line_end] == "\n"
              line_end += 1
            end
            removed_range = Parser::Source::Range.new(processed_source.buffer, line_start, line_end)
            corrector.remove(removed_range)

            # Replace reads/writes of @ivar and local var with method call in the class.
            self.replace_reads(corrector, class_node, ivar, method_name, line_start, line_end)
            self.replace_local_reads(corrector, class_node, method_name, line_start, line_end)
            self.replace_writes(corrector, class_node, stmt, ivar, method_name, line_start, line_end)
          end

          def replace_reads(corrector, class_node, ivar, method_name, line_start, line_end)
            self.prism_each(::Prism::InstanceVariableReadNode).each do |read_node|
              unless read_node.name.to_s == ivar
                next
              end
              unless self.inside?(read_node, class_node)
                next
              end
              if read_node.location.start_character_offset >= line_start &&
                      read_node.location.end_character_offset <= line_end
                next
              end

              corrector.replace(self.prism_node_range(read_node), method_name)
            end
          end

          def replace_local_reads(corrector, class_node, method_name, line_start, line_end)
            self.prism_each(::Prism::LocalVariableReadNode).each do |read_node|
              unless read_node.name.to_s == method_name
                next
              end
              unless self.inside?(read_node, class_node)
                next
              end
              if read_node.location.start_character_offset >= line_start &&
                      read_node.location.end_character_offset <= line_end
                next
              end

              corrector.replace(self.prism_node_range(read_node), method_name)
            end

            self.prism_each(::Prism::CallNode).each do |call_node|
              unless call_node.receiver.nil?
                next
              end
              unless call_node.name.to_s == method_name
                next
              end
              unless call_node.arguments.nil? || call_node.arguments.arguments.empty?
                next
              end
              unless call_node.block.nil?
                next
              end
              unless self.inside?(call_node, class_node)
                next
              end
              # rubocop:disable Nathank/CommentStructure
              # bare method-call style `breakpoint` (no parens) appears as CallNode in some cases;
              # LocalVariableReadNode covers most cases, but be safe.
              # rubocop:enable Nathank/CommentStructure
            end
          end

          def replace_writes(corrector, class_node, stmt, ivar, method_name, line_start, line_end)
            self.prism_each(::Prism::InstanceVariableWriteNode).each do |write_node|
              unless write_node.name.to_s == ivar
                next
              end
              unless self.inside?(write_node, class_node)
                next
              end
              if write_node.equal?(stmt)
                next
              end
              if write_node.location.start_character_offset >= line_start &&
                      write_node.location.end_character_offset <= line_end
                next
              end

              # Replace only the variable name token (keeps `=` / operator write shape if any).
              corrector.replace(self.prism_range(write_node.name_loc), method_name)
            end
          end

          def inside?(node, container)
            n_start = node.location.start_character_offset
            n_end = node.location.end_character_offset
            c_start = container.location.start_character_offset
            c_end = container.location.end_character_offset
            n_start >= c_start && n_end <= c_end
          end
      end
    end
  end
end
