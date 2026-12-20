# frozen_string_literal: true

module Models
  module Matrix
    class Event < ActiveRecord::Base
      self.table_name = "matrix_events"

      # `type` is a matrix event type, not a subclass name.
      self.inheritance_column = nil

      MEDIA_MSGTYPES = %w[m.image m.video m.audio m.file].freeze

      THREAD     = "m.thread"
      REPLACE    = "m.replace"
      ANNOTATION = "m.annotation"
      REFERENCE  = "m.reference"

      AGGREGATIONS = [THREAD, REPLACE, ANNOTATION].freeze

      validates :event_id, presence: true, uniqueness: true
      validates :room_id, :sender, :type, presence: true

      scope :in_room, ->(room_id){where(room_id: room_id)}
      scope :chronological, ->{order(:origin_server_ts)}
      scope :undecryptable, ->{where.not(decryption_error: nil)}

      scope :in_thread, ->(root_id){where(relates_to_id: root_id, rel_type: THREAD)}

      scope :main_timeline, ->{where(rel_type: nil).or(where.not(rel_type: AGGREGATIONS))}

      def media_event?
        if redacted? || !decryption_error.to_s.empty?
          false
        elsif type == "m.sticker"
          !media_mxc.nil?
        else
          type == "m.room.message" && MEDIA_MSGTYPES.include?(content["msgtype"]) && !media_mxc.nil?
        end
      end

      def edited?
        self.class.where(relates_to_id: event_id, rel_type: REPLACE).exists?
      end

      def reply_to_id = content.dig("m.relates_to", "m.in_reply_to", "event_id")

      def formatted_body = presence(content["formatted_body"])

      def sender_member
        RoomMember.find_by(room_id: room_id, member_id: sender)
      end

      def sender_profile
        GlobalProfile.find_by(matrix_user_id: sender)
      end

      def sender_name
        sender_member&.name || sender_profile&.display_name || sender
      end

      def sender_avatar_url
        sender_member&.avatar_url || sender_profile&.avatar_url
      end

      def reactions(member_id = nil)
        self.class
            .where(relates_to_id: event_id, rel_type: ANNOTATION)
            .to_a
            .group_by{|event| event.content.dig("m.relates_to", "key")}
            .reject{|key, _| key.nil?}
            .map do |key, events|
              {
                key:   key,
                count: events.size,
                mine:  events.any?{|event| event.sender == member_id}
              }
            end
      end

      def media_mxc              = presence(content["url"])
      def thumbnail_mxc          = presence(content.dig("info", "thumbnail_url"))
      def media_content_type     = presence(content.dig("info", "mimetype"))
      def thumbnail_content_type = presence(content.dig("info", "thumbnail_info", "mimetype"))

      def media_filename
        name = content["body"].to_s.strip.tr("/\\", "-").sub(/\A\.+/, "").strip
        if name.empty?
          name = "attachment"
        end
        if File.extname(name).empty?
          ext = Marcel::TYPE_EXTS[media_content_type.to_s]&.first
          if ext
            "#{name}.#{ext}"
          else
            name
          end
        else
          name
        end
      end

      def preview_text
        if redacted?
          "Message deleted"
        elsif decryption_error.to_s.empty?
          case type
          when "m.room.message" then truncate(content["body"].to_s, 120)
          when "m.reaction"     then "Reacted #{content.dig("m.relates_to", "key")}"
          else type
          end
        else
          "Encrypted message"
        end
      end

      private

      def presence(value)
        if value.to_s.empty?
          nil
        else
          value
        end
      end

      def truncate(string, length)
        if string.length <= length
          string
        else
          "#{string[0, length - 3]}..."
        end
      end
    end
  end
end
