# frozen_string_literal: true

module RuboCop
  module Cop
    module Local
      class NoConsoleLogging < Base
        MSG = "Do not log through `Console` directly; use `Rails.logger.%<level>s` " \
              "so logging goes through Console::Adapter::Rails (tags, silencing, config)."

        MSG_LOGGER = "Do not reach for `Console.logger`; use `Rails.logger`, which " \
                     "console-adapter-rails already backs with Console."

        # Console's severity methods, plus `call`, its lowest-level entry point.
        LEVELS = %i[debug info warn error fatal call].freeze

        def on_send(node)
          if console_logger?(node)
            add_offense(node, message: MSG_LOGGER)
          elsif LEVELS.include?(node.method_name) && console_receiver?(node.receiver)
            add_offense(node, message: format(MSG, level: node.method_name))
          end
        end

        private

        def console_logger?(node)
          node.method_name == :logger &&
            const_console?(node.receiver) &&
            !level_call_on?(node)
        end

        def level_call_on?(node)
          parent = node.parent

          parent&.send_type? && parent.receiver.equal?(node) && LEVELS.include?(parent.method_name)
        end

        def console_receiver?(receiver)
          const_console?(receiver) ||
            (receiver&.send_type? && receiver.method_name == :logger && const_console?(receiver.receiver))
        end

        def const_console?(node)
          node&.const_type? && node.short_name == :Console && (node.namespace.nil? || node.namespace.cbase_type?)
        end
      end
    end
  end
end
