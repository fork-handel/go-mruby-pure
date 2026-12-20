# frozen_string_literal: true

module RuboCop
  module Cop
    module PlaatFm
      class NoDirectGlibLog < ::RuboCop::Cop::Base
        MSG = "Use Log instead of direct logging/output methods."

        DISALLOWED_METHODS = %i[warn puts p pp print printf putc].freeze

        def on_send(node)
          if allowed_context?(node)
            nil
          else
            if direct_glib_log?(node) || direct_output?(node)
              add_offense(node)
            end
          end
        end

        private

          def direct_glib_log?(node)
            glib_log_receiver?(node.receiver) || glib_log_method_call?(node)
          end

          def glib_log_receiver?(node)
            node&.const_type? && node.const_name == "GLib::Log"
          end

          def glib_log_method_call?(node)
            node.method_name == :Log && node.receiver&.const_type? && node.receiver.const_name == "GLib"
          end

          def direct_output?(node)
            if DISALLOWED_METHODS.include?(node.method_name)
              receiver = node.receiver
              receiver.nil? || kernel_receiver?(receiver) || stdio_receiver?(receiver)
            else
              false
            end
          end

          def kernel_receiver?(node)
            node&.const_type? && node.const_name == "Kernel"
          end

          def stdio_receiver?(node)
            if node&.gvar_type? && %i[$stdout $stderr].include?(node.children.first)
              true
            else
              node&.const_type? && %w[STDOUT STDERR].include?(node.const_name)
            end
          end

          def allowed_context?(node)
            node.each_ancestor(:module, :class).any? do |ancestor|
              name = ancestor.identifier
              name&.const_type? && name.const_name.to_s.split("::").last == "Log"
            end
          end
      end
    end
  end
end

