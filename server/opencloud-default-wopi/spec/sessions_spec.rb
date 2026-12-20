# frozen_string_literal: true

require_relative "../lib/wopi/app/sessions"

# What Wopi::Response gives a caller, as this code reads it.
class Answer
  attr_reader :status, :lock

  def initialize(status, lock = nil)
    @status = status
    @lock = lock
  end

  def success? = status == 200
  def lock_mismatch? = status == 409
  def meaning = "status #{status}"
  def documented? = true
  def item_version = "v2"
end

# The CheckFileInfo fields this code reads, and no more.
Info = Struct.new(:supports_locks, :file_extension, :base_file_name, keyword_init: true)

# The lock lifecycle, which is the part of this client with real branching in it: one lease per
# session, refreshed on a timer, with a deferral for a host that is merely unwell and a hard
# stop for one that has taken the lock away. Modelled on coolwsd's LockContext
# (collabora wsd/Storage.hpp), whose behaviour these examples pin.
#
# The host is a fake rather than a real WOPI server: every case here is about what this client
# does with an answer, and the answers worth testing are the ones a real host gives rarely.
RSpec.describe Wopi::App::Sessions do
  # One scripted answer per operation, so a case can say "the second refresh fails".
  let(:answers){{}}

  let(:client) do
    scripted = answers
    calls = []

    Class.new do
      define_method(:calls){calls}

      define_method(:answer) do |operation|
        calls << operation
        queued = scripted[operation]

        if queued.is_a?(Array)
          queued.shift || answer_ok
        else
          queued || answer_ok
        end
      end

      define_method(:answer_ok){Answer.new(200)}
      define_method(:lock){|lock:| answer(:lock)}
      define_method(:refresh_lock){|lock:| answer(:refresh)}
      define_method(:unlock){|lock:| answer(:unlock)}
      define_method(:put_file){|lock:, content:| answer(:put)}
    end.new
  end

  let(:supports_locks){true}
  let(:contents){File.read(File.expand_path("../lib/wopi/app/templates/diagram.bpmn", __dir__))}

  let(:session) do
    info = Info.new(supports_locks: supports_locks, file_extension: ".bpmn",
      base_file_name: "process.bpmn")
    fake_client = client
    body = contents

    Class.new do
      define_method(:action){"edit"}
      define_method(:client){fake_client}
      define_method(:info){info}
      define_method(:contents){body}
      define_method(:editable?){true}
      define_method(:lock){|token| fake_client.lock(lock: token)}
    end.new
  end

  def open(writing: true)
    allow(Wopi::App::Session).to receive(:open).and_return(session)

    described_class.open(action: "edit", wopi_src: "https://host/wopi/files/1",
      access_token: "token", writing: writing)
  end

  # Nothing is due until the refresh period has passed, so a case that wants a refresh says so
  # by ageing the lease rather than by sleeping through it.
  def age!(entry)
    entry.locked_at = 0
    entry.retry_at = nil
  end

  after do
    described_class.instance_variable_get(:@entries).clear
  end

  describe "opening" do
    it "takes the lock once, with a token it keeps" do
      entry = open

      expect(client.calls).to eq([:lock])
      expect(entry.held).to be(true)
      expect(entry.lock).to match(/\Amodeler-lock[0-9a-f]{8}\z/)
    end

    it "decides the editor by parsing the file, not by its extension" do
      expect(open.kind).to eq("bpmn")
    end

    context "when the host hands over an empty placeholder" do
      let(:contents){""}

      it "seeds it from the modeler's own template, placeholders filled in" do
        entry = open

        expect(entry.contents).to include("bpmn:definitions")
        expect(entry.contents.scan(/\{\{.*?\}\}/)).to be_empty
        expect(entry.kind).to eq("bpmn")
      end
    end

    context "when the host does not support locks" do
      let(:supports_locks){false}

      it "mints no token and asks for nothing" do
        entry = open

        expect(entry.lock).to be_nil
        expect(client.calls).to be_empty
        expect(described_class.lease(entry)[:writable]).to be(true)
      end
    end

    context "for an action that only views" do
      it "does not lock" do
        open(writing: false)

        expect(client.calls).to be_empty
      end
    end
  end

  describe "the heartbeat" do
    it "does nothing while the lease is fresh" do
      entry = open
      described_class.heartbeat(entry)

      expect(client.calls).to eq([:lock])
    end

    it "refreshes the lock once the period has passed" do
      entry = open
      age!(entry)
      described_class.heartbeat(entry)

      expect(client.calls).to eq([:lock, :refresh])
      expect(entry.held).to be(true)
    end

    context "when the host answers 503" do
      let(:answers){{refresh: [Answer.new(503)]}}

      it "defers a retry and keeps the session writable" do
        entry = open
        age!(entry)
        described_class.heartbeat(entry)

        expect(entry.held).to be(false)
        expect(entry.trouble).to be_nil
        expect(entry.failures).to eq(1)
        expect(described_class.lease(entry)[:writable]).to be(true)
      end

      # The bug this pins: a failed attempt leaves the lock unheld, so a `due?` that asks
      # "do we hold it?" before consulting the deferral re-attempts on every single
      # heartbeat and the back-off never happens.
      it "attempts nothing again until the deferral has passed" do
        entry = open
        age!(entry)
        described_class.heartbeat(entry)
        client.calls.clear

        described_class.heartbeat(entry)

        expect(client.calls).to be_empty
      end

      it "takes the lock back when the deferral has passed" do
        entry = open
        age!(entry)
        described_class.heartbeat(entry)
        client.calls.clear

        entry.retry_at = 0
        described_class.heartbeat(entry)

        expect(client.calls).to eq([:lock])
        expect(entry.held).to be(true)
        expect(entry.failures).to eq(0)
        expect(entry.retry_at).to be_nil
      end
    end

    context "when the host keeps answering 503" do
      let(:answers) do
        {refresh: [Answer.new(503)], lock: [Answer.new(200), Answer.new(503), Answer.new(503)]}
      end

      it "gives the lock up as lost after three tries" do
        entry = open

        3.times do
          age!(entry)
          described_class.heartbeat(entry)
        end

        expect(entry.trouble).to eq(:conflict)
        expect(described_class.lease(entry)[:writable]).to be(false)
      end
    end

    context "when the host answers 409" do
      let(:answers){{refresh: [Answer.new(409, "someone-elses-lock")]}}

      it "stops writing at once, because asking again cannot win it back" do
        entry = open
        age!(entry)
        described_class.heartbeat(entry)

        expect(entry.trouble).to eq(:conflict)
        expect(entry.writable?).to be(false)
        expect(entry.retry_at).to be_nil
      end
    end
  end

  describe "saving" do
    it "is one PutFile under the lock already held" do
      entry = open
      client.calls.clear

      described_class.save(entry, "<updated/>")

      expect(client.calls).to eq([:put])
      expect(entry.contents).to eq("<updated/>")
    end

    context "when the token has run out" do
      let(:answers){{put: [Answer.new(401)]}}

      it "reports an expired session and keeps the bytes it had" do
        entry = open
        described_class.save(entry, "<updated/>")

        expect(entry.trouble).to eq(:expired)
        expect(entry.contents).to include("bpmn:definitions")
      end
    end
  end

  describe "closing" do
    it "releases the lock and forgets the session" do
      entry = open
      client.calls.clear

      described_class.close(entry.id)

      expect(client.calls).to eq([:unlock])
      expect(described_class[entry.id]).to be_nil
    end
  end
end
