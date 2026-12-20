# frozen_string_literal: true

require "json"
require "open3"
require "socket"
require "timeout"

module PlaatFm
  module Shared
    module Cloudfs
      Error = Class.new(StandardError)

      module_function

      def bin = ENV.fetch("CLOUDFS_BIN", "cloudfs")

      # --- CLI: mount setup / lifecycle ---

      def run(*args, stdin: nil)
        cmd = [bin, *args.map(&:to_s)]
        out, err, status = Open3.capture3(*cmd, stdin_data: stdin)
        unless status.success?
          if err.to_s.empty?
            message = out.to_s
          else
            message = err.to_s
          end
          raise Error, _("%{message}") % { message: message }
        end

        out
      end

      def add(name:, root:, mountpoint:, remote:, remote_user:, password:, **options)
        args = ["mount", "add", name, root, mountpoint, "--remote", remote, "--remote-user", remote_user]
        if options[:owner]
          args.push("--owner", options[:owner])
        end
        if options[:poll_interval]
          args.push("--poll-interval", options[:poll_interval])
        end
        if options[:transfer_speed]
          args.push("--transfer-speed", options[:transfer_speed])
        end
        if options[:remote_insecure]
          args.push("--remote-insecure")
        end
        if options[:force]
          args.push("--force")
        end
        run(*args, stdin: password.to_s)
      end

      def auth_set(name:, username:, password:)
        run("auth", "set", name, "--username", username, stdin: password.to_s)
      end

      def up(name) = run("mount", "up", name)

      def down(name) = run("mount", "down", name)

      def remove(name) = run("mount", "rm", name)

      def mount_status(name) = run("mount", "status", name)

      def list = run("mount", "ls")

      def status(name)
        mount_status(name).each_line.with_object({}) do |line, state|
          key, value = line.split(":", 2)
          if value
            state[key.strip] = value.strip
          end
        end
      rescue Error
        {}
      end

      def configured?(name)
        status(name).then do |state|
          !state["config"].to_s.empty? && state["error"].to_s.empty?
        end
      end

      def running?(name) = status(name)["running"] == "true"

      def mounts
        list.each_line.drop(1).filter_map do |line|
          fields = line.split(/\s{2,}/).map(&:strip).reject(&:empty?)
          unless fields.length < 2
            {
              name: fields[0],
              status: fields[1],
              pid: fields[2].to_i,
              mountpoint: fields[3].to_s,
              remote: fields[4].to_s
            }
          end
        end
      rescue Error
        []
      end

      # --- Socket: live queries ---

      def socket_path(name)
        status(name)["socket"].to_s
      end

      def control_call(name, cmd, args = {})
        path = socket_path(name)
        unless File.exist?(path)
          raise Error, _("socket not found: %{path}") % { path: path }
        end

        response = nil
        UNIXSocket.open(path) do |sock|
          sock.write(JSON.generate({ "id" => 1, "cmd" => cmd, "args" => args }) + "\n")
          sock.flush

          Timeout.timeout(10) do
            sock.each_line do |line|
              line = line.strip
              if line.empty? || !line.start_with?("{")
                next
              end

              res = JSON.parse(line)
              if res.key?("ok")
                response = res
                break
              end
            end
          end
        end

        unless response
          raise Error, _("socket closed before response")
        end

        response
      rescue Errno::ENOENT, Errno::ECONNREFUSED => e
        raise Error, _("%{message}") % { message: e.message }
      end

      def downloads(name) = control_call(name, "downloads.ls")

      def uploads(name) = control_call(name, "uploads.ls")

      def download_pause(name, id) = control_call(name, "downloads.pause", { "id" => id })

      def download_resume(name, id) = control_call(name, "downloads.resume", { "id" => id })

      def download_cancel(name, id) = control_call(name, "downloads.cancel", { "id" => id })

      def upload_pause(name, id) = control_call(name, "uploads.pause", { "id" => id })

      def upload_resume(name, id) = control_call(name, "uploads.resume", { "id" => id })

      def upload_cancel(name, id) = control_call(name, "uploads.cancel", { "id" => id })
    end
  end
end
