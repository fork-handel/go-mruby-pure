# frozen_string_literal: true

module DAV
  class Error < StandardError
  end

  class Failure < Error
    def self.for(response)
      self.new(
        response.status.to_s + ": " + self.condition_of(response),
        status: response.status,
        retry_after: response.headers["retry-after"],
      )
    end

    # A DAV error body is a precondition element; anything else is bytes.
    def self.condition_of(response)
      body = response.read.to_s

      body[%r{<[^>]*:?([a-z-]+)\s*/>}, 1] || body[0, 200]
    end

    def initialize(message, status:, retry_after: nil)
      super(message)

      @status = status
      @retry_after = retry_after
    end

    attr :status

    attr :retry_after
  end
end
