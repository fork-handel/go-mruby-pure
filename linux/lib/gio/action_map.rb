#!/usr/bin/env ruby
#
# action_map.rb
# Copyright (C) 2026 nathan <nathan@elitedesk>
#
# Distributed under terms of the MIT license.
#

module Gio
  module ActionMap
    unless instance_methods(false).include?(:add_action_returning_action)
      alias_method :add_action_returning_action, :add_action

      def add_action(action)
        add_action_returning_action(action)
        action
      end
    end
  end
end
