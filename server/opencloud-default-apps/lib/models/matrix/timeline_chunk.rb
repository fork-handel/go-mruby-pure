# frozen_string_literal: true

module Models
  module Matrix
    class TimelineChunk < ActiveRecord::Base
      self.table_name = "matrix_timeline_chunks"

      EVENT = "event"
      GAP   = "gap"
      KINDS = [EVENT, GAP].freeze

      MAIN = ""

      validates :room_id, presence: true
      validates :chunk_id, presence: true, uniqueness: {scope: %i[room_id thread_root_id]}
      validates :kind, inclusion: {in: KINDS}

      scope :in_timeline, lambda{|room_id, thread_root_id = MAIN|
        where(room_id: room_id, thread_root_id: thread_root_id)
      }

      scope :gaps, ->{where(kind: GAP)}
      scope :events, ->{where(kind: EVENT)}

      scope :first_chunk, ->{where(previous_chunk_id: nil)}
      scope :last_chunk, ->{where(next_chunk_id: nil)}

      def gap? = kind == GAP

      def self.complete?(room_id:, thread_root_id: MAIN)
        where(
          room_id:        room_id,
          thread_root_id: thread_root_id,
          kind:           GAP
        ).empty?
      end

      def previous_chunk = sibling(previous_chunk_id)
      def next_chunk     = sibling(next_chunk_id)

      def entries
        TimelineEntry
          .where(
            room_id:        room_id,
            thread_root_id: thread_root_id,
            chunk_id:       chunk_id
          )
          .order(:position)
      end

      private

      def sibling(id)
        if id.nil?
          nil
        else
          self.class.find_by(
            room_id:        room_id,
            thread_root_id: thread_root_id,
            chunk_id:       id
          )
        end
      end
    end
  end
end
