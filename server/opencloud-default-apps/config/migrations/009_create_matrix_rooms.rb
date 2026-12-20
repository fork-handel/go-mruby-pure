# frozen_string_literal: true

class CreateMatrixRooms < ActiveRecord::Migration[8.0]
  def change
    create_table :matrix_rooms do |t|
      t.text :avatar_url
      t.datetime :created_at, precision: nil, null: false
      t.boolean :direct, default: false, null: false
      t.boolean :encrypted, default: false, null: false
      t.integer :highlight_count, default: 0, null: false
      t.bigint :last_activity_at
      t.text :membership, default: "join", null: false
      t.integer :max_power_level, default: 0, null: false
      t.text :name
      t.jsonb :pinned, default: [], null: false
      t.text :room_id, null: false
      t.boolean :space, default: false, null: false
      t.text :topic
      t.integer :unread_count, default: 0, null: false

      t.datetime :updated_at, precision: nil, null: false
      t.text :canonical_alias
      t.jsonb :alt_aliases, default: [], null: false

      t.text :room_version
      t.text :creator
      t.boolean :federated, default: true, null: false
      t.text :predecessor_room_id

      t.boolean :tombstoned, default: false, null: false
      t.text :successor_room_id

      t.text :join_rule
      t.jsonb :join_rule_allow, default: [], null: false
      t.text :guest_access
      t.text :history_visibility

      t.jsonb :encryption, default: {}, null: false

      t.jsonb :latest_event

      t.jsonb :heroes, default: [], null: false
      t.integer :joined_member_count, default: 0, null: false
      t.integer :invited_member_count, default: 0, null: false

      t.text :display_name

      t.boolean :favourite, default: false, null: false
      t.boolean :low_priority, default: false, null: false

      t.boolean :marked_unread, default: false, null: false
      t.text :marked_unread_source

      t.text :fully_read_event_id

      t.text :notification_mode

      t.integer :num_unread, default: 0, null: false
      t.integer :num_notifications, default: 0, null: false
      t.integer :num_mentions, default: 0, null: false
      t.text :latest_receipt_event_id

      t.text :prev_batch
      t.text :sync_info, default: "no_state", null: false
      t.boolean :members_synced, default: false, null: false
      t.boolean :encryption_state_synced, default: false, null: false

      t.boolean :key_backup_fully_downloaded, default: false, null: false

      t.jsonb :retention, default: {}, null: false
      t.jsonb :member_hints, default: {}, null: false
      t.jsonb :rtc_members, default: {}, null: false

      t.index :last_activity_at, name: :index_matrix_rooms_on_last_activity_at
      t.index :room_id, unique: true, name: :index_matrix_rooms_on_room_id
    end
  end
end
