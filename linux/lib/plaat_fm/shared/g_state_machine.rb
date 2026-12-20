#!/usr/bin/env ruby
#
# g_state_machine.rb
# Copyright (C) 2026 nathan <nathan@elitedesk>
#
# Distributed under terms of the MIT license.
#

require 'glib2'
require_relative "../../../core_ext/kernel"

module GStateMachine
  InvalidEvent = Class.new(NoMethodError)
  InvalidState = Class.new(ArgumentError)

  def self.included(base)
    base.install_property(GLib::Param::String.new('state', 'State', nil, '', :readable))
    base.signal_new('state-changed', GLib::Signal::RUN_FIRST, nil, nil, String, String, String)
  end

  def state
    @state
  end

  def transitions_for
    @transitions_for ||= {}
  end

  def guards_for
    @guards_for ||= {}
  end

  def on(key, &block)
    (@callbacks ||= Hash.new { |h, k| h[k] = [] })[key] << block
  end

  # Registers the states an event moves between, with an optional guard given as `if:` or as a block.
  # @parameter event [Symbol] the event the transitions belong to.
  # @parameter transitions [Hash] the state each state moves to.
  # @parameter if [Proc, Symbol, nil] a guard the payload has to pass, as in `when(:login, {unauthenticated: :discovering}, if: ->(url) { url.start_with?('https://') })`.
  # @returns [void]
  def when(event, transitions, if: nil, &block)
    transitions_for[event] = transitions
    guard = binding.local_variable_get(:if) || block
    if guard
      guards_for[event] = guard
    end
  end

  def trigger(event, payload = nil)
    trigger?(event, payload) and change(event, payload)
  end

  def trigger!(event, payload = nil)
    trigger(event, payload) or
      raise InvalidState.new(_("Event '%{event}' not valid from state '%{state}' (or blocked by guard)") % { event: event, state: @state })
  end

  def trigger?(event, payload = nil)
    unless transitions_for.key?(event)
      raise InvalidEvent
    end

    transitions_for[event].key?(@state) && guard_passes?(event, payload)
  end

  def events
    transitions_for.keys
  end

  def triggerable_events(payload = nil)
    events.select { |event| trigger?(event, payload) }
  end

  def states
    transitions_for.values.map(&:to_a).flatten.uniq
  end

  private

    def init_state_machine(initial_state)
      @state = initial_state
    end

    def guard_passes?(event, payload)
      guard = guards_for[event]

      if guard
        case guard
        when Symbol then send(guard, payload)
        else guard.call(payload)
        end
      else
        true
      end
    end

    def change(event, payload = nil)
      old_state = @state
      @state = transitions_for[event][@state]

      if @callbacks
        callbacks = @callbacks[@state] + @callbacks[:any]
      else
        callbacks = []
      end

      callbacks.each { |callback| callback.call(event, payload) }

      notify('state')
      signal_emit('state-changed', @state.to_s, old_state.to_s, event.to_s)

      true
    end
end
