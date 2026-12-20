# frozen_string_literal: true

module Models
  module Matrix
    class ThreadSubscription < ActiveRecord::Base
      self.table_name = "matrix_thread_subscriptions"

      SUBSCRIBED   = "subscribed"
      UNSUBSCRIBED = "unsubscribed"
      STATUSES     = [SUBSCRIBED, UNSUBSCRIBED].freeze

      validates :room_id, presence: true
      validates :event_id, presence: true, uniqueness: {scope: :room_id}
      validates :status, inclusion: {in: STATUSES}

      scope :in_room, ->(room_id){where(room_id: room_id)}
      scope :subscribed, ->{where(status: SUBSCRIBED)}

      scope :by_bump_stamp, ->{order(Arel.sql("bump_stamp DESC NULLS LAST"))}

      def subscribed? = status == SUBSCRIBED

      def root
        Event.find_by(event_id: event_id)
      end

      def replies
        Event.where(room_id: room_id).in_thread(event_id)
      end
    end
  end
end
