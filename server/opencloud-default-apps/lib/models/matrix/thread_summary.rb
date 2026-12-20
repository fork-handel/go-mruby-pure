# frozen_string_literal: true

module Models
  module Matrix
    class ThreadSummary < ActiveRecord::Base
      self.table_name = "matrix_thread_summaries"

      validates :room_id, presence: true
      validates :event_id, presence: true, uniqueness: {scope: :room_id}

      scope :in_room, ->(room_id){where(room_id: room_id)}

      scope :by_latest_reply, lambda{
        order(Arel.sql(<<~SQL))
          (SELECT origin_server_ts FROM matrix_events
            WHERE matrix_events.event_id = matrix_thread_summaries.latest_reply_id)
          DESC NULLS LAST
        SQL
      }

      def root
        Event.find_by(event_id: event_id)
      end

      def replies
        Event.where(room_id: room_id).in_thread(event_id).chronological
      end

      def subscription
        ThreadSubscription.find_by(room_id: room_id, event_id: event_id)
      end

      def latest_reply
        Event.find_by(event_id: latest_reply_id)
      end
    end
  end
end
