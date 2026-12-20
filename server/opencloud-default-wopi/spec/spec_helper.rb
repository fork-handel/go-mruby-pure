# frozen_string_literal: true

require "console"

RSpec.configure do |config|
  config.disable_monkey_patching!
  config.expect_with(:rspec){|expectations| expectations.syntax = :expect}
  config.order = :random
end
