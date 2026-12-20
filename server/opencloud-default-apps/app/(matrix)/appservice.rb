# frozen_string_literal: true

# THE APPLICATION SERVICE: the half of a bridge a homeserver pushes to, which stores rather than
# bridges. Every event in a transaction lands in matrix_events as PLAINTEXT.
#
# A transaction carries no keys of its own, so the room keys arrive beside it as to-device
# messages (MSC2409, which config/matrix-appservice.yaml asks for and the homeserver must have
# enabled). An event whose key has not arrived yet is stored with its ciphertext in `raw` and the
# reason in `decryption_error`, and read as soon as the key turns up -- in the same transaction,
# the next one, or after a restart.

require "async/matrix/bridge"
require "async/matrix/e2ee"
require "console"
require "yaml"

require_relative "../../lib/models/matrix/schema"

class Appservice
  CONFIG = File.expand_path("../../config/matrix-appservice.yaml", __dir__)

  # The server name the service's users belong to, which the registration's namespaces name.
  SERVER_NAME = ENV.fetch("MATRIX_SERVER_NAME", "kremlin.email")

  # Where the homeserver actually answers, which is not the server name.
  HOMESERVER = ENV.fetch("MATRIX_HOMESERVER_URL", "https://chat.kremlin.email")

  # Stable, because the keys other devices encrypt to belong to it.
  DEVICE_ID = ENV.fetch("MATRIX_APPSERVICE_DEVICE", "TASKS-APPSERVICE")

  # Synapse sends to-device messages under the unstable name as well as the stable one.
  TO_DEVICE = %i[to_device de.sorunome.msc2409.to_device].freeze

  DEFERRED = "deferred"

  # What is worth reading again: an event still waiting for its key, or one whose key was refused
  # and may yet be given. A row whose error is anything else failed for good.
  WAITING = "decryption_error = ? OR decryption_error LIKE 'm.%'"

  def self.default
    self.load(
      as_token: ENV.fetch("MATRIX_APPSERVICE_AS_TOKEN"),
      hs_token: ENV.fetch("MATRIX_APPSERVICE_HS_TOKEN")
    )
  end

  def self.load(as_token:, hs_token:, server_name: SERVER_NAME, device_id: DEVICE_ID)
    document = YAML.safe_load_file(CONFIG).merge("as_token" => as_token, "hs_token" => hs_token)

    new(
      Async::Matrix::Bridge::Registration.new(document, homeserver: "https://#{server_name}"),
      device_id: device_id
    )
  end

  def initialize(registration, device_id: DEVICE_ID)
    @registration = registration
    @device = Device.new(user_id: registration.sender, device_id: device_id)
  end

  attr_reader :registration, :device

  # The middleware the homeserver talks to, which server.rb serves at /_matrix/app/v1.
  def service
    Async::Matrix::Bridge::Service.new(@registration){|transaction| accept(transaction)}.tap do |service|
      service.query_user{|user_id| @registration.covers?("users", user_id)}
    end
  end

  # The device this service is, made and published: without keys nobody can encrypt a room key to
  # it, and nothing it stores from an encrypted room would ever be plaintext.
  def publish!(client)
    bot = @registration.bot(client)

    bot.register!
    bot.device!(@device.device_id, display_name: "Tasks")

    @device.publish!(bot.on(@device.device_id))
  end

  def accept(transaction)
    # The keys first: one which arrives with the batch reads the events behind it.
    keys!(transaction)

    transaction.each_room do |room_id, events|
      events.each{|event| store!(event, room_id: room_id)}
    end

    read_deferred!
    @device.persist!
  end

  def keys!(transaction)
    TO_DEVICE.flat_map{|key| transaction.value.dig(key, :events) || []}.each do |raw|
      @device.machine.each_device_event(raw){|_event| nil}
    rescue StandardError => error
      # A key which releases an event it cannot read raises here, having been accepted.
      Console.warn(self, "Could not read a device message.", type: raw[:type], error: error)
    end
  end

  def store!(event, room_id:, sealed: nil)
    case event.content
    when Async::Matrix::Events::RoomEncrypted
      case unseal(event, room_id: room_id)
      in [Async::Matrix::Events::Envelope => plain, _]
        write!(plain, room_id: room_id, sealed: event)
      in [nil, error]
        write!(event, room_id: room_id, sealed: event, error: error)
      end
    else
      write!(event, room_id: room_id, sealed: sealed)
    end
  end

  # The plaintext, or why there is none: the code the sender gave for refusing the session, that it
  # is still waiting, or what went wrong. An event which cannot be read is a row rather than a
  # failure, because failing the transaction asks the homeserver to push it again for ever.
  def unseal(event, room_id:)
    case @device.machine.decrypt(event, room_id: room_id)
    in nil
      [nil, @device.machine.store.refused(room_id, event.content[:session_id]) || DEFERRED]
    in Async::Matrix::Events::Envelope => plain
      [plain, nil]
    end
  rescue StandardError => error
    Console.warn(self, "Could not read an event.", room_id: room_id, event_id: event[:event_id], error: error)

    [nil, error.message]
  end

  def write!(event, room_id:, sealed: nil, error: nil)
    relates = event.content.to_h[:"m.relates_to"] || {}

    Models::Matrix::Event.find_or_initialize_by(event_id: event.event_id).update!(
      room_id:          room_id,
      sender:           event.sender,
      type:             event.type,
      state_key:        event.is_a?(Async::Matrix::Events::StateEvent) ? event.state_key : nil,
      content:          event.content.to_h,
      origin_server_ts: event.origin_server_ts || 0,
      relates_to_id:    relates[:event_id],
      rel_type:         relates[:rel_type],
      session_id:       sealed&.content&.[](:session_id),
      raw:              sealed&.to_h,
      unsigned:         event.unsigned || {},
      decryption_error: error
    )
  end

  # A key arrives after the events it reads, and the machine's own pending list does not survive a
  # restart, so what waited is found in the store rather than in memory.
  def read_deferred!
    Models::Matrix::Event.where(WAITING, DEFERRED).where.not(raw: nil).each do |row|
      if @device.machine.store.session?(row.room_id, row.session_id)
        sealed = @device.machine.wrap(symbolize(row.raw), room_id: row.room_id)

        case unseal(sealed, room_id: row.room_id)
        in [Async::Matrix::Events::Envelope => plain, _]
          write!(plain, room_id: row.room_id, sealed: sealed)
        in [nil, error]
          # Only a hard failure is written back: waiting again would be the row as it is.
          unless error == DEFERRED
            row.update!(decryption_error: error)
          end
        end
      end
    end
  end

  # jsonb reads back with string keys, and every event class reads symbols.
  def symbolize(value)
    case value
    when Hash
      value.to_h{|key, held| [key.to_sym, symbolize(held)]}
    when Array
      value.map{|held| symbolize(held)}
    else
      value
    end
  end

  # The one device this service holds keys on, and what it remembers between restarts.
  #
  # The whole device pickles into one blob rather than a row per session, because that is the only
  # persistence the machine offers: #dump carries the Olm account, the Olm sessions and the Megolm
  # sessions together, and #load is the only thing which reads it back.
  class Device
    OLM_DUMP = "olm_dump"

    SESSION_DUMP = "megolm_sessions"

    def initialize(user_id:, device_id:)
      @user_id = user_id
      @device_id = device_id
    end

    attr_reader :user_id, :device_id

    def machine
      @machine ||= remembered(restored || fresh)
    end

    def crypto = machine.crypto

    def persist!
      Models::Matrix::KV.set!(OLM_DUMP, machine.dump(Models::Matrix::Crypto.pickle_key))
      Models::Matrix::KV.set!(SESSION_DUMP, sessions)
    end

    def discard!
      Models::Matrix::KV.unset!(OLM_DUMP)
      Models::Matrix::KV.unset!(SESSION_DUMP)
    end

    # Device keys, one time keys and a fallback key: a sender encrypts a room key to this device
    # with one of them, and a device with none is sent nothing.
    def publish!(client)
      machine = self.machine

      machine.crypto.generate_one_time_keys(machine.crypto.one_time_key_target)
      machine.crypto.generate_fallback_key

      answer = client.keys.upload_keys(
        device_keys:   machine.device_keys,
        one_time_keys: machine.signed_one_time_keys,
        fallback_keys: machine.signed_fallback_key
      )

      machine.crypto.published_one_time_keys!
      persist!

      answer
    end

    def restored
      dumped = Models::Matrix::KV[OLM_DUMP]

      unless dumped.to_s.empty?
        Async::Matrix::E2EE::Machine.load(
          dumped,
          Models::Matrix::Crypto.pickle_key,
          user_id:   @user_id,
          device_id: @device_id,
          crypto:    Async::Matrix::E2EE::Olm
        )
      end
    rescue Async::Matrix::MismatchedAccountError => error
      Console.warn(self, "The stored device belongs to another user.", expected: error.expected, got: error.got)

      discard!

      nil
    end

    def fresh
      Async::Matrix::E2EE::Machine.new(
        user_id:   @user_id,
        device_id: @device_id,
        crypto:    Async::Matrix::E2EE::Olm.new
      )
    end

    # Which sessions the device holds, which the pickle does not say: the keys are in it, the
    # bookkeeping around them is not.
    def sessions
      machine.store.sessions.map do |(room_id, session_id), held|
        {
          "room_id" => room_id,
          "session_id" => session_id,
          "sender" => held[:sender],
          "imported" => held[:imported],
          "first_known_index" => held[:first_known_index],
          "device_id" => held[:device_id],
          "shareable" => held[:shareable]
        }
      end
    end

    def remembered(machine)
      Models::Matrix::KV[SESSION_DUMP].to_a.each do |held|
        machine.store.remember(
          held["room_id"],
          session_id:        held["session_id"],
          sender:            held["sender"],
          imported:          held["imported"],
          first_known_index: held["first_known_index"],
          device_id:         held["device_id"],
          shareable:         held["shareable"]
        )
      end

      machine
    end
  end
end
