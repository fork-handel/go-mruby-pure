# frozen_string_literal: true

require "console"
require "securerandom"

require_relative "diagram"
require_relative "session"
require_relative "templates"

module Wopi
  module App
    # The open editing sessions, by id.
    #
    # A WOPI host POSTs to an action URL once, with the WOPISrc and an access token in the body,
    # and that is the only time it hands them over. Everything after it -- loading the file,
    # saving it, holding the lock -- is the browser asking this client to act, so the credential
    # has to live somewhere between the two.
    #
    # It lives here, and the browser gets an opaque id instead. The alternative is putting the
    # token in the page, which is what Collabora does (FileServer.cpp substitutes %ACCESS_TOKEN%
    # into cool.html) and what this deliberately does not: the token opens the user's file on the
    # host, and a frame that never holds it cannot leak it to a script or a crash reporter.
    #
    # In the process, not in a database: a token is good for minutes, a restart drops every
    # session along with every token that was still valid, and the host re-opens.
    module Sessions
      # How long an entry outlives its last use. The host's token usually dies first.
      TTL = Integer(ENV.fetch("SESSION_TTL", "3600"))

      # How often a held lock is re-acquired, as coolwsd's storage.wopi.locking.refresh. The
      # host's own lease is 30 minutes per [MS-WOPI] section 3.3.5.1.14, so this is half of it.
      REFRESH = Integer(ENV.fetch("LOCK_REFRESH", "900"))

      # When a refresh fails for a reason that might pass, the next attempt is this soon rather
      # than a whole period away -- Collabora's LockContext::deferRetry, whose comment is the
      # reason: the lease we hold is running down while we wait to be let back in.
      RETRY_AFTER = 30

      # How many deferred retries before the lock is given up as lost.
      MAX_FAILURES = 3

      # The statuses worth another attempt. Everything else is an answer, not an outage --
      # Collabora draws the same line in CheckFileInfo.cpp: "Getting no answer is not the same
      # as getting one we don't like."
      TRANSIENT = [408, 429, 500, 502, 503, 504].freeze

      # @attribute id [String] the opaque id the browser holds.
      # @attribute session [Wopi::App::Session] the file and the client that reaches it.
      # @attribute kind [String] which editor opens it: "bpmn", "dmn" or "form".
      # @attribute contents [String] the file as it was last read or written.
      # @attribute lock [String, nil] the lock token, minted once and kept for the session.
      # @attribute held [Boolean] whether the host currently grants us that lock.
      # @attribute locked_at [Integer, nil] when it was last acquired or refreshed.
      # @attribute retry_at [Integer, nil] when a deferred refresh may be attempted.
      # @attribute failures [Integer] consecutive transient refresh failures.
      # @attribute trouble [Symbol, nil] :expired, :conflict or nil -- why writing stopped.
      # @attribute touched_at [Integer] when it was last used.
      Entry = Struct.new(:id, :session, :kind, :contents, :lock, :held, :locked_at, :retry_at,
        :failures, :trouble, :touched_at, keyword_init: true) do
        # @returns [Boolean] whether this session may still write to the host.
        def writable? = trouble.nil? && session.editable?
      end

      @entries = {}
      @mutex = Mutex.new

      class << self
        # Opens a session against the host and remembers it.
        #
        # CheckFileInfo first, because it is the first call any WOPI client makes and the only
        # honest place to find out the token is no good. Then GetFile, because which editor the
        # file gets is decided by parsing it -- the modeler's rule, not the extension's.
        #
        # @parameter action [String] the action the host asked for.
        # @parameter wopi_src [String] the WOPISrc it supplied.
        # @parameter access_token [String] the token it supplied.
        # @parameter writing [Boolean] whether the action edits, so a lock is taken.
        # @parameter proof_key [OpenSSL::PKey::RSA, nil] this client's key.
        # @returns [Wopi::App::Sessions::Entry, nil] the entry, or nil if the host refused.
        def open(action:, wopi_src:, access_token:, writing: false, proof_key: nil)
          session = Session.open(action: action, wopi_src: wopi_src,
            access_token: access_token, proof_key: proof_key)

          if session.nil?
            nil
          else
            remember(session).tap do |entry|
              if writing
                acquire(entry)
              end
            end
          end
        end

        # @parameter id [String] the session id.
        # @returns [Wopi::App::Sessions::Entry, nil] the entry, if it is still open.
        def [](id)
          @mutex.synchronize do
            expire_idle!
            @entries[id.to_s]&.tap{|entry| entry.touched_at = now}
          end
        end

        # Releases the lock and forgets the session.
        #
        # @parameter id [String] the session id.
        # @returns [void]
        def close(id)
          entry = @mutex.synchronize{@entries.delete(id.to_s)}

          unless entry.nil?
            release(entry)
          end
        end

        # The heartbeat: re-acquires the lock if it is due, and reports where the session stands.
        #
        # One lease for the whole session, refreshed on a timer, is Collabora's model
        # (wsd/Storage.hpp's LockContext) and the one the protocol is written for. Taking and
        # dropping a lock around each save instead would leave the file unlocked between them,
        # which is the thing a lock exists to prevent.
        #
        # It is driven from the browser rather than from a timer here, and that is the one place
        # this deliberately differs from coolwsd: it holds a WebSocket, so it knows when a
        # session ends. This client holds nothing, so a server-side timer would refresh the lock
        # of a tab that was closed an hour ago. A heartbeat that stops when the page unmounts
        # lets the host's own lease expire, which is the correct outcome.
        #
        # @parameter entry [Wopi::App::Sessions::Entry] the open session.
        # @returns [Hash] the lease, for the page.
        def heartbeat(entry)
          if due?(entry)
            refresh(entry)
          end

          lease(entry)
        end

        # @parameter entry [Wopi::App::Sessions::Entry] the open session.
        # @returns [Hash] what the page needs to know about the lock and the token.
        def lease(entry)
          {
            held: !!entry.held,
            writable: entry.writable?,
            trouble: entry.trouble,
            # Milliseconds, as the host's own access_token_ttl is, so the page compares both
            # against Date.now() without converting either.
            refreshIn: entry.held ? [REFRESH - (now - entry.locked_at.to_i), 0].max * 1000 : nil
          }
        end

        # Writes the file back, under the lock this session already holds.
        #
        # @parameter entry [Wopi::App::Sessions::Entry] the open session.
        # @parameter contents [String] the file to write.
        # @returns [Wopi::Response] the host's answer.
        def save(entry, contents)
          entry.session.client.put_file(lock: entry.lock.to_s, content: contents).tap do |answered|
            if answered.success?
              entry.contents = contents
              entry.failures = 0
            else
              diagnose(entry, answered)
            end
          end
        end

        private

        # @parameter session [Wopi::App::Session] the session to remember.
        # @returns [Wopi::App::Sessions::Entry] its entry.
        def remember(session)
          contents = initial_contents(session)

          Entry.new(
            id: SecureRandom.urlsafe_base64(24),
            session: session,
            kind: kind_of(session, contents),
            contents: contents,
            # Minted once and kept, as LockContext does with "cool-lock" + 8 hex: the host
            # matches this string on every later call, so a new one per call would collide
            # with the lock we already hold.
            lock: session.info.supports_locks ? "modeler-lock#{SecureRandom.hex(4)}" : nil,
            held: false,
            failures: 0,
            touched_at: now
          ).tap do |entry|
            @mutex.synchronize do
              expire_idle!
              @entries[entry.id] = entry
            end
          end
        end

        # The file as the editor should first see it.
        #
        # `editnew` is the host saying the file is new, and a host that creates a placeholder
        # leaves it empty either way, so both arrive here as no bytes -- and an editor cannot
        # open no bytes. The modeler's own starter diagram stands in, and the first save is what
        # puts it on the host.
        #
        # @parameter session [Wopi::App::Session] the open session.
        # @returns [String] the contents.
        def initial_contents(session)
          fetched = session.contents.to_s

          if fetched.strip.empty?
            Templates.for(Diagram.kind_for_extension(extension(session))).to_s
          else
            fetched
          end
        end

        # @parameter session [Wopi::App::Session] the open session.
        # @parameter contents [String] what the host returned.
        # @returns [String, nil] the editor that opens it.
        def kind_of(session, contents)
          Diagram.kind_of(contents) || Diagram.kind_for_extension(extension(session))
        end

        # CheckFileInfo's FileExtension carries the leading dot; BaseFileName is the fallback,
        # because the field is optional and OpenCloud leaves it out.
        #
        # @parameter session [Wopi::App::Session] the open session.
        # @returns [String] the extension, without a dot.
        def extension(session)
          declared = session.info.file_extension.to_s.delete_prefix(".")

          if declared.empty?
            File.extname(session.info.base_file_name.to_s).delete_prefix(".").downcase
          else
            declared.downcase
          end
        end

        # @parameter entry [Wopi::App::Sessions::Entry] the open session.
        # @returns [Boolean] whether a refresh is due.
        def due?(entry)
          if entry.lock.nil? || !entry.writable?
            false
          elsif entry.retry_at
            # Before the held check, not after: a failed attempt leaves the lock unheld, so
            # asking "do we hold it?" first would re-attempt on every heartbeat and the
            # deferral would never apply. A deferred retry also replaces the period rather than
            # adding to it -- the lease is running down while we wait to be let back in.
            now >= entry.retry_at
          elsif !entry.held
            true
          else
            now - entry.locked_at.to_i >= REFRESH
          end
        end

        # Takes the lock for the first time.
        #
        # @parameter entry [Wopi::App::Sessions::Entry] the open session.
        # @returns [void]
        def acquire(entry)
          unless entry.lock.nil?
            settle(entry, entry.session.lock(entry.lock), "Lock")
          end
        end

        # Re-acquires it, or takes it if a previous attempt failed.
        #
        # @parameter entry [Wopi::App::Sessions::Entry] the open session.
        # @returns [void]
        def refresh(entry)
          if entry.held
            settle(entry, entry.session.client.refresh_lock(lock: entry.lock), "RefreshLock")
          else
            acquire(entry)
          end
        end

        # @parameter entry [Wopi::App::Sessions::Entry] the open session.
        # @parameter answered [Wopi::Response] the host's answer.
        # @parameter what [String] the operation, for the log.
        # @returns [void]
        def settle(entry, answered, what)
          if answered.success?
            entry.held = true
            entry.locked_at = now
            entry.retry_at = nil
            entry.failures = 0
            entry.trouble = nil
          else
            entry.held = false
            Console.warn(self, "#{what} refused", status: answered.status,
              meaning: answered.meaning, lock: answered.lock)
            diagnose(entry, answered)
          end
        end

        # What a refusal means for the session: wait and retry, or stop writing.
        #
        # @parameter entry [Wopi::App::Sessions::Entry] the open session.
        # @parameter answered [Wopi::Response] the host's answer.
        # @returns [void]
        def diagnose(entry, answered)
          if TRANSIENT.include?(answered.status)
            defer(entry)
          elsif answered.lock_mismatch?
            # Someone else holds the host's lock. Ours is gone and asking again will not get it
            # back, so the editor goes read-only rather than overwriting their work.
            entry.trouble = :conflict
            entry.retry_at = nil
          elsif answered.status == 401 || answered.status == 403
            # The token the action URL handed us has run out. Nothing on this side can mint
            # another: only the host can, by opening the file again.
            entry.trouble = :expired
            entry.retry_at = nil
          end
        end

        # @parameter entry [Wopi::App::Sessions::Entry] the open session.
        # @returns [void]
        def defer(entry)
          entry.failures = entry.failures.to_i + 1
          entry.retry_at = now + RETRY_AFTER

          if entry.failures >= MAX_FAILURES
            entry.trouble = :conflict
            entry.retry_at = nil
            Console.warn(self, "giving up on the lock", failures: entry.failures)
          end
        end

        # A failed unlock is not worth reporting: the host expires the lease on its own, and
        # there is nothing left to do about it either way.
        #
        # @parameter entry [Wopi::App::Sessions::Entry] the session being closed.
        # @returns [void]
        def release(entry)
          if entry.held && !entry.lock.nil?
            entry.session.client.unlock(lock: entry.lock)
            entry.held = false
          end
        rescue StandardError => error
          Console.warn(self, "unlock failed", error)
        end

        # Called under the mutex. An idle session is one whose page went away without closing
        # it -- a crashed tab, or a host that navigated the frame elsewhere.
        #
        # @returns [void]
        def expire_idle!
          @entries.delete_if do |_id, entry|
            (entry.touched_at + TTL < now).tap do |idle|
              if idle
                release(entry)
              end
            end
          end
        end

        def now = Process.clock_gettime(Process::CLOCK_MONOTONIC).to_i
      end
    end
  end
end
