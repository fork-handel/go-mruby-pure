# frozen_string_literal: true

require_relative "../../lib/plaat_fm/shared/cloudfs"

describe PlaatFm::Shared::Cloudfs do
  with ".run" do
    it "returns stdout on success" do
      status = Struct.new(:success?).new(true)
      mock(Open3).replace(:capture3) { |*command, **options|
        expect(command).to be == ["cloudfs", "mount", "ls"]
        expect(options[:stdin_data]).to be == nil
        ["ok\n", "", status]
      }

      expect(PlaatFm::Shared::Cloudfs.run("mount", "ls")).to be == "ok\n"
    end

    it "raises Cloudfs::Error with stderr on failure" do
      status = Struct.new(:success?).new(false)
      mock(Open3).replace(:capture3) { ["", "boom\n", status] }

      expect { PlaatFm::Shared::Cloudfs.run("mount", "ls") }.to raise_exception(PlaatFm::Shared::Cloudfs::Error) do |error|
        expect(error.message).to be == "boom\n"
      end
    end

    it "raises Cloudfs::Error with stdout when stderr is empty" do
      status = Struct.new(:success?).new(false)
      mock(Open3).replace(:capture3) { ["bad\n", "", status] }

      expect { PlaatFm::Shared::Cloudfs.run("mount", "ls") }.to raise_exception(PlaatFm::Shared::Cloudfs::Error) do |error|
        expect(error.message).to be == "bad\n"
      end
    end
  end

  with ".bin" do
    it "defaults to cloudfs" do
      old = ENV["CLOUDFS_BIN"]
      ENV.delete("CLOUDFS_BIN")
      expect(PlaatFm::Shared::Cloudfs.bin).to be == "cloudfs"
    ensure
      if old.nil?
        ENV.delete("CLOUDFS_BIN")
      else
        ENV["CLOUDFS_BIN"] = old
      end
    end

    it "respects CLOUDFS_BIN" do
      old = ENV["CLOUDFS_BIN"]
      ENV["CLOUDFS_BIN"] = "/opt/cloudfs"
      expect(PlaatFm::Shared::Cloudfs.bin).to be == "/opt/cloudfs"
    ensure
      if old.nil?
        ENV.delete("CLOUDFS_BIN")
      else
        ENV["CLOUDFS_BIN"] = old
      end
    end
  end

  with ".add" do
    it "builds the mount add command" do
      calls = []
      mock(PlaatFm::Shared::Cloudfs).replace(:run) { |*args, **kwargs| calls << [args, kwargs]; "" }

      PlaatFm::Shared::Cloudfs.add(
        name: "acct",
        root: "/root",
        mountpoint: "/mnt",
        remote: "https://x/dav/",
        remote_user: "alice",
        password: "secret",
        owner: "1000:1000",
        poll_interval: "5s",
        transfer_speed: "10M",
        remote_insecure: true,
        force: true
      )

      expect(calls).to be == [[
        [
          "mount", "add", "acct", "/root", "/mnt",
          "--remote", "https://x/dav/",
          "--remote-user", "alice",
          "--owner", "1000:1000",
          "--poll-interval", "5s",
          "--transfer-speed", "10M",
          "--remote-insecure",
          "--force"
        ],
        { stdin: "secret" }
      ]]
    end
  end

  with ".auth_set" do
    it "passes credentials through stdin" do
      calls = []
      mock(PlaatFm::Shared::Cloudfs).replace(:run) { |*args, **kwargs| calls << [args, kwargs]; "" }

      PlaatFm::Shared::Cloudfs.auth_set(name: "acct", username: "alice", password: "secret")

      expect(calls).to be == [[["auth", "set", "acct", "--username", "alice"], { stdin: "secret" }]]
    end
  end

  with "lifecycle wrappers" do
    it "delegates mount commands" do
      calls = []
      mock(PlaatFm::Shared::Cloudfs).replace(:run) { |*args, **kwargs| calls << [args, kwargs]; args.join(" ") }

      expect(PlaatFm::Shared::Cloudfs.up("acct")).to be == "mount up acct"
      expect(PlaatFm::Shared::Cloudfs.down("acct")).to be == "mount down acct"
      expect(PlaatFm::Shared::Cloudfs.remove("acct")).to be == "mount rm acct"
      expect(PlaatFm::Shared::Cloudfs.mount_status("acct")).to be == "mount status acct"
      expect(PlaatFm::Shared::Cloudfs.list).to be == "mount ls"
    end
  end

  with ".socket_path" do
    it "uses XDG_RUNTIME_DIR when present" do
      old_runtime = ENV["XDG_RUNTIME_DIR"]
      ENV["XDG_RUNTIME_DIR"] = "/run/user/1000"

      expect(PlaatFm::Shared::Cloudfs.socket_path("acct")).to be == "/run/user/1000/cloudfs/mounts/acct/control.sock"
    ensure
      if old_runtime.nil?
        ENV.delete("XDG_RUNTIME_DIR")
      else
        ENV["XDG_RUNTIME_DIR"] = old_runtime
      end
    end

    it "falls back to XDG_STATE_HOME when runtime dir is empty" do
      old_runtime = ENV["XDG_RUNTIME_DIR"]
      old_state = ENV["XDG_STATE_HOME"]
      ENV["XDG_RUNTIME_DIR"] = ""
      ENV["XDG_STATE_HOME"] =  "/state"

      expect(PlaatFm::Shared::Cloudfs.socket_path("acct")).to be == "/state/cloudfs/mounts/acct/control.sock"
    ensure
      if old_runtime.nil?
        ENV.delete("XDG_RUNTIME_DIR")
      else
        ENV["XDG_RUNTIME_DIR"] = old_runtime
      end
      if old_state.nil?
        ENV.delete("XDG_STATE_HOME")
      else
        ENV["XDG_STATE_HOME"] = old_state
      end
    end
  end

  with ".control_call" do
    it "returns the parsed ok response" do
      socket = Class.new do
        attr_reader :written

        def initialize(lines)
          @lines = lines
          @written = +""
        end

        def write(data) = @written << data
        def flush = true
        def each_line(&block) = @lines.each(&block)
      end.new(["\n", "not json\n", "{\"ok\":true,\"result\":{\"items\":[]}}\n"])

      mock(File).wrap(:exist?) { |original, path|
        if path.end_with?("control.sock")
          true
        else
          original.call(path)
        end
      }
      mock(UNIXSocket).replace(:open) { |_path, &block| block.call(socket) }

      response = PlaatFm::Shared::Cloudfs.control_call("acct", "downloads.ls")

      expect(response).to be == { "ok" => true, "result" => { "items" => [] } }
      expect(socket.written).to be == "{\"id\":1,\"cmd\":\"downloads.ls\",\"args\":{}}\n"
    end

    it "raises when socket is missing" do
      mock(File).wrap(:exist?) { |original, path|
        if path.end_with?("control.sock")
          false
        else
          original.call(path)
        end
      }

      expect { PlaatFm::Shared::Cloudfs.control_call("acct", "downloads.ls") }
        .to raise_exception(PlaatFm::Shared::Cloudfs::Error)
    end
  end

  with "control helpers" do
    it "maps download and upload commands" do
      calls = []
      mock(PlaatFm::Shared::Cloudfs).replace(:control_call) { |name, cmd, args = {}| calls << [name, cmd, args]; { "ok" => true } }

      PlaatFm::Shared::Cloudfs.downloads("acct")
      PlaatFm::Shared::Cloudfs.uploads("acct")
      PlaatFm::Shared::Cloudfs.download_pause("acct", "d1")
      PlaatFm::Shared::Cloudfs.download_resume("acct", "d1")
      PlaatFm::Shared::Cloudfs.download_cancel("acct", "d1")
      PlaatFm::Shared::Cloudfs.upload_pause("acct", "u1")
      PlaatFm::Shared::Cloudfs.upload_resume("acct", "u1")
      PlaatFm::Shared::Cloudfs.upload_cancel("acct", "u1")

      expect(calls).to be == [
        ["acct", "downloads.ls", {}],
        ["acct", "uploads.ls", {}],
        ["acct", "downloads.pause", { "id" => "d1" }],
        ["acct", "downloads.resume", { "id" => "d1" }],
        ["acct", "downloads.cancel", { "id" => "d1" }],
        ["acct", "uploads.pause", { "id" => "u1" }],
        ["acct", "uploads.resume", { "id" => "u1" }],
        ["acct", "uploads.cancel", { "id" => "u1" }]
      ]
    end
  end
end
