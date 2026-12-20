# frozen_string_literal: true

module RuboCop
  module Cop
    module PlaatFm
      # Bans use of `defined?` and any method ending with `defined?`.
      class NoDefined < ::RuboCop::Cop::Base
        MSG = "Do not use `defined?` or methods ending with `defined?`."

        # @param node [RuboCop::AST::Node]
        # @return [void]
        def on_defined?(node)
          add_offense(node)
        end

        # @param node [RuboCop::AST::Node]
        # @return [void]
        def on_send(node)
          if node.method_name.to_s.end_with?("defined?")
            add_offense(node)
          end
        end
        alias on_csend on_send
      end
    end
  end
end
