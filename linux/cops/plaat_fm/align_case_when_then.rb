# frozen_string_literal: true

# rubocop:disable Nathank/CommentStructure
# Released under the Apache License, Version 2.0.
# Copyright, 2026, by General Intelligence Systems.

# Aligns `then` keywords in single-line `when` clauses within a `case`.
#
# @example
#   case value
#   when :foo then do_a    # NO
#   when :longer then do_b # NO
#   end
#
# @example
#   case value
#   when :foo    then do_a # YES
#   when :longer then do_b # YES
#   end
# rubocop:enable Nathank/CommentStructure

require "rubocop/nathank/support/prism_source"

module RuboCop
  module Cop
    module PlaatFm
      class AlignCaseWhenThen < ::RuboCop::Cop::Base
        include ::RuboCop::Nathank::PrismSource
        extend ::RuboCop::Cop::AutoCorrector

        MSG = "Align `then` with the other single-line `when` clauses in this `case`."

        def on_new_investigation
          self.prism_each(::Prism::CaseNode).each do |node|
            self.check_case(node)
          end
        end

        private

          def check_case(node)
            clauses = node.conditions.select { |condition| self.inline_then?(condition) }
            if clauses.size < 2
              nil
            else
              target = clauses.map { |clause| clause.then_keyword_loc.start_character_column }.max
              clauses.each do |clause|
                column = clause.then_keyword_loc.start_character_column
                if column == target
                  next
                end
    
                range = self.prism_range(clause.then_keyword_loc)
                add_offense(range) do |corrector|
                  corrector.insert_before(range, " " * (target - column))
                end
              end
            end
          end

        # A `when` clause with an explicit `then` and its body on the same line.
          def inline_then?(node)
            then_loc = node.then_keyword_loc
            if then_loc.nil?
              false
            else
              statements = node.statements
              if statements.nil? || statements.body.empty?
                false
              else
                node.keyword_loc.start_line == then_loc.start_line &&
                  then_loc.start_line == statements.body.first.location.start_line
              end
            end
          end
      end
    end
  end
end
