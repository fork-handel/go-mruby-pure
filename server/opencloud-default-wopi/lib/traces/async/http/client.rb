# frozen_string_literal: true

# Released under the MIT License.
# Copyright, 2025-2026, by Samuel Williams.

require "async/http/client"
require "traces/provider"

CLIENT_REQUEST_HEADERS = ["accept", "content-type", "content-length"]
CLIENT_RESPONSE_HEADERS = ["content-type", "content-length", "server", "date", "vary", "location", "cache-control", "retry-after", "x-request-id"]

Traces::Provider(Async::HTTP::Client) do
	def call(request)
		attributes = {
			'http.method': request.method,
			'http.authority': request.authority || self.authority,
			'http.scheme': request.scheme || self.scheme,
			'http.path': request.path,
		}
		
		if protocol = request.protocol
			attributes["http.protocol"] = protocol
		end
		
		if length = request.body&.length
			attributes["http.request.length"] = length
		end
		
		CLIENT_REQUEST_HEADERS.each do |name|
			if value = request.headers[name]
				attributes["http.request.header.#{name}"] = value.is_a?(Array) ? value.join(", ") : value.to_s
			end
		end
		
		Traces.trace("async.http.client.call", attributes: attributes) do |span|
			if context = Traces.trace_context
				request.headers["traceparent"] = context.to_s
			end
			
			super.tap do |response|
				if version = response&.version
					span["http.version"] = version
				end
				
				if status = response&.status
					span["http.status_code"] = status
					
					if status >= 400 && span.respond_to?(:status=)
						span.status = ::OpenTelemetry::Trace::Status.error("HTTP #{status}")
					end
				end
				
				if length = response.body&.length
					span["http.response.length"] = length
				end
				
				if headers = response&.headers
					CLIENT_RESPONSE_HEADERS.each do |name|
						if value = headers[name]
							span["http.response.header.#{name}"] = value.is_a?(Array) ? value.join(", ") : value.to_s
						end
					end
				end
			end
		end
	end
	
	def make_response(request, connection, attempt)
		attributes = {
			attempt: attempt,
		}
		
		Traces.trace("async.http.client.make_response", attributes: attributes) do
			super
		end
	end
end
