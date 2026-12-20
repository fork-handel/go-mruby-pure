# frozen_string_literal: true

require "rubocop/nathank/comment_structure"

module RuboCop
  module Nathank
    class CommentStructure
      remove_const(:HEADER)

      HEADER = /\A#\s*(frozen_string_literal:|Released under|Copyright\b|Distributed under|!)/
    end
  end
end
