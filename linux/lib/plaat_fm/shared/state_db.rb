#!/usr/bin/env ruby
#
# state_rb.rb
# Copyright (C) 2026 nathan <nathan@elitedesk>
#
# Distributed under terms of the MIT license.
#
require 'extralite'
require 'fileutils'

module PlaatFm
  module Shared
    class StateDb
      DB_PATH = File.join(ENV.fetch("XDG_STATE_HOME", File.expand_path("~/.local/state")), "fm.plaat", "sync.db")
      VERSION = 1

      def initialize(path = DB_PATH)
        FileUtils.mkdir_p(File.dirname(path))
        db.busy_timeout = 5
        db.pragma(journal_mode: "wal")
        db.execute <<~SQL
          create table if not exists metadata(
            path varchar(4096),
            etag varchar(32),
            modtime integer,
            filesize integer,
            primary key(path)
          )
        SQL
        db.execute("create table if not exists version(major integer, minor integer, patch integer)")
        version = db.query_single_splat("select major from version")
        if version.nil?
          db.execute("insert into version values (1, 0, 0)")
        elsif version != VERSION
          db.execute("delete from version")
          db.execute("insert into version values (1, 0, 0)")
          db.execute("delete from metadata")
        end
      end
      def db = @db ||= Extralite::Database.new(path)


      def set_record(path, etag, modtime, filesize)
        db.transaction do
          db.execute("insert or replace into metadata values (?, ?, ?, ?)", path, etag, modtime, filesize)
        end
        self
      end

      def get_record(path)
        db.query_single_hash("select * from metadata where path = ?", path)
      end

      def all_records
        db.query("select * from metadata order by path")
      end

      def integrity_check
        db.integrity_check
      end

      def wal_checkpoint
        db.wal_checkpoint(:full)
      end

      def close
        wal_checkpoint
        db.close
      end
    end
  end
end
