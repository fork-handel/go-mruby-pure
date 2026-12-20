# frozen_string_literal: true

# Released under the MIT License.
# Copyright, 2025-2026, by Samuel Williams.

require "async/http/server"
require "traces/provider"

SERVER_REQUEST_HEADERS = ["accept", "content-type", "content-length", "referer", "x-forwarded-for", "x-forwarded-proto", "x-request-id"]
SERVER_RESPONSE_HEADERS = ["content-type", "content-length", "location", "cache-control", "vary", "retry-after", "x-request-id"]

Traces::Provider(Async::HTTP::Server) do
	def call(request)
		if trace_parent = request.headers["traceparent"]
			Traces.trace_context = Traces::Context.parse(trace_parent.join, request.headers["tracestate"], remote: true)
		end
		
		attributes = {
			'http.version': request.version,
			'http.method': request.method,
			'http.authority': request.authority,
			'http.scheme': request.scheme,
			'http.path': request.path,
			'http.user_agent': request.headers["user-agent"],
		}
		
		if length = request.body&.length
			attributes["http.request.length"] = length
		end
		
		if protocol = request.protocol
			attributes["http.protocol"] = protocol
		end
		
		SERVER_REQUEST_HEADERS.each do |name|
			if value = request.headers[name]
				attributes["http.request.header.#{name}"] = value.is_a?(Array) ? value.join(", ") : value.to_s
			end
		end
		
		Traces.trace("async.http.server.call", attributes: attributes) do |span|
			super.tap do |response|
				if status = response&.status
					span["http.status_code"] = status
					
					if status >= 500 && span.respond_to?(:status=)
						span.status = ::OpenTelemetry::Trace::Status.error("HTTP #{status}")
					end
				end
				
				if length = response&.body&.length
					span["http.response.length"] = length
				end
				
				if headers = response&.headers
					SERVER_RESPONSE_HEADERS.each do |name|
						if value = headers[name]
							span["http.response.header.#{name}"] = value.is_a?(Array) ? value.join(", ") : value.to_s
						end
					end
				end
			end
		end
	end
end
