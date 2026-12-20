# frozen_string_literal: true

require_relative "error"

module DAV
  # A class level verb never checks the status, so every write checks it here.
  module Submit
    TOO_MANY_REQUESTS = 429

    MAXIMUM_ATTEMPTS = 4

    MAXIMUM_DELAY = 30.0

    def submit(klass, resource, payload = nil, method: :put)
      self.with_retry do
        klass.public_send(method, resource, payload) do |target, response|
          unless response.success?
            raise Failure.for(response)
          end

          # A PUT answers 201 with no body, so there is no representation yet;
          # leaving the value unset makes the next read fetch what was stored
          # rather than inventing it.
          body = response.read

          klass.new(target, value: (body unless body.nil? || body == ""), metadata: response.headers)
        end
      end
    end

    def discard(klass, resource)
      self.with_retry do
        klass.delete(resource) do |_target, response|
          unless response.success?
            raise Failure.for(response)
          end

          true
        end
      end
    end

    def with_retry(attempts: MAXIMUM_ATTEMPTS, &block)
      attempt = 1

      while true
        begin
          break block.call
        rescue Failure => failure
          if attempt >= attempts
            raise
          end

          unless failure.status == TOO_MANY_REQUESTS
            raise
          end

          delay = failure.retry_after.to_f

          if delay <= 0.0 || delay > MAXIMUM_DELAY
            raise
          end

          attempt += 1

          sleep(delay)
        end
      end
    end
  end
end
