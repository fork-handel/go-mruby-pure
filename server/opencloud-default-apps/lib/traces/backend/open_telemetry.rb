# frozen_string_literal: true

require "opentelemetry"
require "traces/context"

module Traces
	module Backend
		module OpenTelemetry
			TRACER = ::OpenTelemetry.tracer_provider.tracer(name)
			
			module Interface
				def trace(name, attributes: nil, &block)
					TRACER.in_span(name, attributes: attributes&.transform_keys(&:to_s), &block)
				end
				
				def trace_context=(context)
					return unless context
					
					span_context = ::OpenTelemetry::Trace::SpanContext.new(
						trace_id: [context.trace_id].pack("H*"),
						span_id: [context.parent_id].pack("H*"),
						trace_flags: ::OpenTelemetry::Trace::TraceFlags.from_byte(context.flags),
						tracestate: ::OpenTelemetry::Trace::Tracestate.from_hash(context.state || {}),
						remote: context.remote?
					)
					
					span = ::OpenTelemetry::Trace.non_recording_span(span_context)
					::OpenTelemetry::Context.attach(::OpenTelemetry::Trace.context_with_span(span))
				end
				
				def active?
					::OpenTelemetry::Trace.current_span != ::OpenTelemetry::Trace::Span::INVALID
				end
				
				def trace_context(span = ::OpenTelemetry::Trace.current_span)
					return nil if span == ::OpenTelemetry::Trace::Span::INVALID
					return nil unless span_context = span.context
					
					flags = 0
					
					if span_context.trace_flags.sampled?
						flags |= Context::SAMPLED
					end
					
					Context.new(
						span_context.trace_id.unpack1("H*"),
						span_context.span_id.unpack1("H*"),
						flags,
						span_context.tracestate.to_h,
						remote: span_context.remote?
					)
				end
				
				def current_context
					::OpenTelemetry::Context.current
				end
				
				def with_context(context)
					if block_given?
						::OpenTelemetry::Context.with_current(context) do
							yield
						end
					else
						::OpenTelemetry::Context.attach(context)
					end
				end
				
				def inject(headers = nil, context = nil)
					context ||= ::OpenTelemetry::Context.current
					headers ||= Hash.new
					
					count = headers.count
					
					::OpenTelemetry.propagation.inject(headers, context: context)
					
					return nil if count == headers.count
					
					return headers
				end
				
				def extract(headers)
					::OpenTelemetry.propagation.extract(headers)
				end
			end
		end
		
		Interface = OpenTelemetry::Interface
	end
end
