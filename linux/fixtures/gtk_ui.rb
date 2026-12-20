# frozen_string_literal: true

require "sus/shared"
require "fileutils"

# Sus integration for GTK UI tests.
#
# Runs GTK UI examples inside an isolated environment and GLib main loop, using plain Sus `describe` / `it` / `expect` and helper methods.
#
# Sequential mode: one GTK session/app run and a series of `it` blocks executed in order, sharing state via `ui`. Run with `PLAAT_FM_UI_TEST=1` (e.g. `bin/test-ui`).
GtkUi = Sus::Shared("gtk ui") do
  begin
    GtkUi::UIState
  rescue NameError
    GtkUi.const_set(:UIState, Struct.new(:app, :window, :application, keyword_init: true))
  end

  # --- Class-level DSL/helpers (installed on the describe/context class) ---

  unless respond_to?(:gtk_application_builder)
    singleton_class.attr_accessor :gtk_application_builder
  end

  unless respond_to?(:gtk_sequential_enabled)
    singleton_class.attr_accessor :gtk_sequential_enabled
  end

  define_singleton_method(:gtk_application) do |app = nil, &block|
    self.gtk_application_builder = block || app
    self.gtk_sequential_enabled = true
  end

  define_singleton_method(:gtk_sequential!) do
    self.gtk_sequential_enabled = true
  end

  define_singleton_method(:gtk_sequential_context?) do
    respond_to?(:gtk_sequential_enabled) && gtk_sequential_enabled
  end

  # Run sequential GTK contexts (all child `it`s as ordered steps) in one isolated environment and one GTK main-loop session.
  unless singleton_class.ancestors.any? { |m| m.instance_variable_get(:@__gtk_ui_context_call_patch__) }
    patch = Module.new do
      @__gtk_ui_context_call_patch__ = true

      def call(assertions)
        if respond_to?(:gtk_sequential_context?) && gtk_sequential_context?
          GtkUi.run_sequential_context(self, assertions) { super(assertions) }
        else
          super
        end
      end
    end
    singleton_class.prepend(patch)
  end

  # --- Instance helpers ---

  def gtk_ui_enabled?
    ENV["PLAAT_FM_UI_TEST"] == "1"
  end

  # Shared state across sequential `it` steps in the same describe context.
  # @returns [GtkUi::UIState] the shared UI state.
  def ui
    self.class.instance_variable_get(:@__gtk_ui_state__) ||
      self.class.instance_variable_set(:@__gtk_ui_state__, GtkUi::UIState.new)
  end

  # Current GTK application for this session/example.
  # @returns [Gtk::Application, Adwaita::Application, nil] the current GTK application.
  def gtk_application
    @__gtk_application__ || ui.app || ui.application
  end

  # Explicit application setter for the current example/session.
  # @parameter application [Gtk::Application, Adwaita::Application] the application to use.
  # @returns [Gtk::Application, Adwaita::Application] the assigned application.
  def gtk_application!(application)
    @__gtk_application__ = application
  end

  # Default widget for screenshots.
  # @parameter widget [Object] the widget or `:__unset__`.
  # @parameter block [Proc, nil] a block returning the widget.
  # @returns [Object, nil] the current widget.
  def gtk_window(widget = :__unset__, &block)
    if block
      @__gtk_window__ = block
    elsif widget != :__unset__
      @__gtk_window__ = widget
    elsif @__gtk_window__.respond_to?(:call)
      @__gtk_window__.call
    else
      @__gtk_window__
    end
  end

  # Pump GLib main context so pending GTK work settles.
  # @parameter timeout [Numeric] the maximum time to spend pumping.
  # @returns [void]
  def gtk_pump(timeout: 0.05)
    context = GLib::MainContext.default
    deadline = Process.clock_gettime(Process::CLOCK_MONOTONIC) + timeout

    while context.pending?
      context.iteration(false)
    end

    while Process.clock_gettime(Process::CLOCK_MONOTONIC) < deadline
      if context.pending?
        context.iteration(false)
      else
        sleep(0.005)
      end
    end

    while context.pending?
      context.iteration(false)
    end
  end

  # Wait until block returns truthy, pumping GTK events.
  # @parameter timeout [Numeric] the maximum wait time in seconds.
  # @parameter interval [Numeric] the pump interval in seconds.
  # @returns [Object] the truthy result.
  def gtk_wait(timeout: 5, interval: 0.05)
    deadline = Process.clock_gettime(Process::CLOCK_MONOTONIC) + timeout
    found = nil

    loop do
      result = yield
      if result
        found = result
        break
      end

      if Process.clock_gettime(Process::CLOCK_MONOTONIC) >= deadline
        raise _("Timed out waiting for GTK condition after %{timeout}s") % { timeout: timeout }
      end

      gtk_pump(timeout: interval)
    end

    found
  end

  def gtk_activate(widget)
    if widget.respond_to?(:activate)
      widget.activate
    elsif widget.respond_to?(:emit_clicked)
      widget.emit_clicked
    else
      raise ArgumentError, _("Don't know how to activate %{widget}") % { widget: widget.class }
    end
    gtk_pump
    widget
  end

  def gtk_click(widget)
    gtk_activate(widget)
  end

  def gtk_set_text(widget, text)
    widget.text = text
    gtk_pump
    text
  end

  def gtk_screenshot(name, widget = nil)
    target = widget || gtk_window
    unless target
      raise _("No widget available to screenshot")
    end

    root = @__gtk_ui_root__ || self.class.instance_variable_get(:@__gtk_ui_root__) || Dir.mktmpdir("plaat-fm-gtk-ui-shots")
    shots = File.join(root, "shots")
    FileUtils.mkdir_p(shots)

    path = File.join(shots, "#{name}.png")
    renderer = Gsk::CairoRenderer.new.tap(&:realize)

    begin
      snapshot = Gtk::Snapshot.new
      Gtk::WidgetPaintable.new(target).snapshot(snapshot, target.width, target.height)
      node = snapshot.to_node
      if node.nil?
        raise _("Widget produced no render node (not realized/mapped yet?)")
      end

      renderer.render_texture(node, nil).save_to_png(path)
    ensure
      renderer.unrealize
    end

    path
  end

  # Per-example around hook.
  #
  # - Sequential context: session/app loop is managed by context `call`; run the example inside that existing loop.
  # - Non-sequential: run this example in its own isolated GTK session.
  around do |&block|
    unless gtk_ui_enabled?
      @__assertions__.skip("Set PLAAT_FM_UI_TEST=1 (e.g. via bin/test-ui) to run GTK UI tests")
      next
    end

    if Thread.current[:gtk_ui_session_active]
      @__gtk_ui_root__ ||= self.class.instance_variable_get(:@__gtk_ui_root__)
      super(&block)
    else
      GtkUi::Environment.with_isolated do |root|
        @__gtk_ui_root__ = root
        GtkUi.run_example_in_gtk_session(self) { super(&block) }
      end
    end
  end

end

begin
  GtkUi::UIState
rescue NameError
  GtkUi.const_set(:UIState, Struct.new(:app, :window, :application, keyword_init: true))
end

class << GtkUi
  def run_sequential_context(context_class, assertions, &block)
    if ENV["PLAAT_FM_UI_TEST"] == "1"
      GtkUi::Environment.with_isolated do |root|
        context_class.instance_variable_set(:@__gtk_ui_root__,  root)
        context_class.instance_variable_set(:@__gtk_ui_state__, GtkUi::UIState.new)
  
        previous = Thread.current[:gtk_ui_session_active]
        Thread.current[:gtk_ui_session_active] = true
  
        app = resolve_context_application(context_class)
        state = context_class.instance_variable_get(:@__gtk_ui_state__)
        state.app ||= app
        state.application ||= app
  
        error = nil
        executed = false
  
        if app.respond_to?(:hold)
          app.hold
        end
  
        app.signal_connect("activate") do
          GLib::Timeout.add(50) do
            begin
              gtk_pump_global(timeout: 0.02)
              block.call
              executed = true
              gtk_pump_global(timeout: 0.02)
            rescue => e
              error = e
            ensure
              if app.respond_to?(:quit)
                app.quit
              end
            end
            false
          end
        end
  
        GLib::Timeout.add_seconds(30) do
          unless executed || error
            error = RuntimeError.new("GTK UI sequential session timed out")
          end
          if app.respond_to?(:quit)
            app.quit
          end
          false
        end
  
        app.run([])
        if error
          raise error
        end
      ensure
        Thread.current[:gtk_ui_session_active] = previous
        if app.respond_to?(:release)
          app.release
        end
      end
    else
      block.call
    end
  end

  def run_example_in_gtk_session(instance, &block)
    app = resolve_instance_application(instance)
    error = nil
    executed = false

    if app.respond_to?(:hold)
      app.hold
    end

    app.signal_connect("activate") do
      GLib::Timeout.add(50) do
        begin
          instance.send(:gtk_pump, timeout: 0.02)
          block.call
          executed = true
          instance.send(:gtk_pump, timeout: 0.02)
        rescue => e
          error = e
        ensure
          if app.respond_to?(:quit)
            app.quit
          end
        end
        false
      end
    end

    GLib::Timeout.add_seconds(30) do
      unless executed || error
        error = RuntimeError.new("GTK UI test timed out")
      end
      if app.respond_to?(:quit)
        app.quit
      end
      false
    end

    app.run([])
    if error
      raise error
    end
  ensure
    if app.respond_to?(:release)
      app.release
    end
  end

  def resolve_context_application(context_class)
    if context_class.respond_to?(:gtk_application_builder)
      builder = context_class.gtk_application_builder
    end
    case builder
    when Proc
      if builder.arity == 0
        app = builder.call
      else
        app = builder.call(context_class)
      end
    when nil
      app = nil
    else
      app = builder
    end

    app ||= default_application
    normalize_application(app)
  end

  def resolve_instance_application(instance)
    app = instance.instance_variable_get(:@__gtk_application__)
    if app.nil? && instance.respond_to?(:gtk_application)
      begin
        app = instance.gtk_application
      rescue ArgumentError
        # gtk_application may be our setter/helper; ignore and fall back.
      end
    end
    app ||= default_application
    normalize_application(app)
  end

  def default_application
    Adwaita::Application.new("fm.plaat.app.test", :flags_none)
  end

  def normalize_application(app)
    if app.respond_to?(:build)
      built = app.build
      if built.is_a?(Gtk::Application) || built.is_a?(Gio::Application)
        app = built
      end
    end

    unless app.is_a?(Gtk::Application) || app.is_a?(Gio::Application)
      raise ArgumentError, _("gtk_application must be a Gtk::Application or build into one")
    end

    app
  end

  def gtk_pump_global(timeout: 0.05)
    context = GLib::MainContext.default
    deadline = Process.clock_gettime(Process::CLOCK_MONOTONIC) + timeout

    while context.pending?
      context.iteration(false)
    end

    while Process.clock_gettime(Process::CLOCK_MONOTONIC) < deadline
      if context.pending?
        context.iteration(false)
      else
        sleep(0.005)
      end
    end

    while context.pending?
      context.iteration(false)
    end
  end

end

require_relative "gtk_ui/environment"
