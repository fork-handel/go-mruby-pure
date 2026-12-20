#!/usr/bin/env ruby
#
# slot.rb
# Copyright (C) 2026 nathan <nathan@elitedesk>
#
# Distributed under terms of the MIT license.
#

module PlaatFm
  module Ui
    module LoggedIn
      class Slot
        def initialize(box, &invoke)
          @box = box
          @built = []
          @nodes = PlaatFm::Ui::LoggedIn::Nodes.new(&invoke)
        end

        def fill(nodes)
          @box.vexpand = !nodes.empty?

          @built = nodes.each_with_index.map do |node, index|
            JSON.generate(node).then do |json|
              if @built[index]&.first == json
                @built[index]
              else
                [json, @nodes.build(node)]
              end
            end
          end

          reconcile(@built.filter_map(&:last))
        end

        private

          def reconcile(widgets)
            widgets.each_with_index do |widget, index|
              child_at(index).then do |current|
                unless current.equal?(widget)
                  if current && widgets.none? { |candidate| candidate.equal?(current) }
                    @box.remove(current)
                  end
                  if index.zero?
                    @box.prepend(widget)
                  else
                    @box.insert_child_after(widget, child_at(index - 1))
                  end
                end
              end
            end

            while child_at(widgets.length)
              @box.remove(child_at(widgets.length))
            end
          end

          def child_at(index)
            @box.first_child.then do |child|
              index.times { child = child&.next_sibling }
              child
            end
          end
      end
    end
  end
end
