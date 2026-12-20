#!/usr/bin/env ruby
#
# loopback_server.rb
# Copyright (C) 2026 nathan <nathan@elitedesk>
#
# Distributed under terms of the MIT license.
#

require "socket"
require "soup3"

module PlaatFm
  module Shared
    class LoopbackServer < Soup::Server
      PATH = "/callback".freeze

      attr_reader :port, :redirect_uri

      type_register

      def initialize(path = PATH)
        super()

        @path = path
        @port = TCPServer.open("127.0.0.1", 0) { |socket| socket.addr[1] }
        @redirect_uri = "http://127.0.0.1:#{@port}#{@path}"

        listen_local(@port, :ipv4_only)
      end

      def receive(&block)
        add_handler(@path) do |_server, message, _path, query|
          status, html = block.call(query.to_h)

          message.set_status(status, nil)
          message.set_response("text/html; charset=utf-8", :copy, html)
        end
      end
    end
  end
end
