# frozen_string_literal: true

# Require order matters: opentelemetry-metrics-sdk patches the sdk, so it has to come after it, and both exporters after that.
require "opentelemetry/sdk"
require "opentelemetry-metrics-sdk"
require "opentelemetry/exporter/otlp"
require "opentelemetry/exporter/otlp_metrics"

require "console"

require "memory/leak"
require "process/metrics"

# Traces and runtime metrics, to the collector on this host.
module Telemetry
  INTERVAL = Integer(ENV.fetch("RUNTIME_METRICS_INTERVAL", "60"))
  THRESHOLD_SIZE = Integer(ENV.fetch("RUNTIME_METRICS_THRESHOLD_SIZE", (10 * 1_048_576).to_s))
  INCREASE_LIMIT = Integer(ENV.fetch("RUNTIME_METRICS_INCREASE_LIMIT", "6"))

  class << self
    def setup
      unless @setup || ENV["OTEL_SDK_DISABLED"] == "true"
        @setup = true
        OpenTelemetry::SDK.configure
        OpenTelemetry.meter_provider.add_metric_reader(
          OpenTelemetry::SDK::Metrics::Export::PeriodicMetricReader.new(
            exporter: OpenTelemetry::Exporter::OTLP::Metrics::MetricsExporter.new
          )
        )

        # Before register!, which reads the first sample's keys to decide which gauges exist.
        sample!
        register!
        sampler

        at_exit {OpenTelemetry.meter_provider.shutdown}
      end
    end

    # Everything a gauge reads is memoized here, so the callbacks the exporter runs are cheap and the cost lands on this loop instead.
    def sample!
      GC.start
      @gc = GC.stat
      @objects = ObjectSpace.count_objects
      @memory = Process::Metrics::General.capture(pid: Process.pid).fetch(Process.pid)&.memory
      @fds = fds
      monitor.sample!
    rescue StandardError => error
      # A gauge that cannot be read is not worth taking the process down for.
      Console.warn(self, "runtime sample failed", error)
    end

    private

    # A thread rather than an async task: this samples the VM, wants nothing of the reactor, and must keep running while a fiber is blocked on an upstream.
    def sampler
      @sampler ||= Thread.new do
        loop do
          sleep(INTERVAL)
          sample!
        end
      end
    end

    def meter = @meter ||= OpenTelemetry.meter_provider.meter("runtime")

    def monitor
      @monitor ||= Memory::Leak::Monitor.new(Process.pid,
        threshold_size: THRESHOLD_SIZE, increase_limit: INCREASE_LIMIT)
    end

    def fds
      Dir.children("/proc/#{Process.pid}/fd").size
    rescue SystemCallError
      0
    end

    def register!
      @gc.each_key do |key|
        meter.create_observable_gauge("gc_#{key}",
          callback: proc{@gc[key]}, description: "GC.stat[:#{key}]")
      end

      @objects.each_key do |key|
        meter.create_observable_gauge("object_count_#{key.to_s.downcase}",
          callback: proc{@objects[key]}, description: "ObjectSpace.count_objects[:#{key}]")
      end

      Process::Metrics::Memory.members.each do |member|
        meter.create_observable_gauge("process_memory_#{member}",
          unit: member.to_s.end_with?("size") ? "By" : "1",
          callback: proc{@memory&.public_send(member) || 0},
          description: "Process::Metrics::Memory##{member}")
      end

      meter.create_observable_gauge("process_open_fds",
        callback: proc{@fds.to_i}, description: "Open file descriptors")

      meter.create_observable_gauge("memory_leak_current_size",
        unit: "By", callback: proc{monitor.current_size},
        description: "Memory::Leak::Monitor#current_size")

      meter.create_observable_gauge("memory_leak_increase_count",
        callback: proc{monitor.increase_count},
        description: "Memory::Leak::Monitor#increase_count")

      meter.create_observable_gauge("memory_leak_leaking",
        callback: proc{monitor.leaking? ? 1 : 0},
        description: "Memory::Leak::Monitor#leaking?")
    end
  end
end
