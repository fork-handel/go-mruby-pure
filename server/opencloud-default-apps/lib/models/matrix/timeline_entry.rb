# frozen_string_literal: true

module Models
  module Matrix
    class TimelineEntry < ActiveRecord::Base
      self.table_name = "matrix_timeline_entries"

      validates :room_id, :chunk_id, presence: true
      validates :position, presence: true, uniqueness: {scope: %i[room_id thread_root_id chunk_id]}
      validates :event_id, presence: true, uniqueness: {scope: %i[room_id thread_root_id]}

      scope :in_timeline, lambda{|room_id, thread_root_id = TimelineChunk::MAIN|
        where(room_id: room_id, thread_root_id: thread_root_id)
      }

      scope :in_chunk, ->(chunk_id){where(chunk_id: chunk_id)}
      scope :ordered, ->{order(:chunk_id, :position)}

      def event
        Event.find_by(event_id: event_id)
      end
    end
  end
end
