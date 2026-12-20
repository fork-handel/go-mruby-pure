# frozen_string_literal: true

class CreateMatrixEvents < ActiveRecord::Migration[8.0]
  def change
    create_table :matrix_events do |t|
      t.jsonb :content, default: {}, null: false
      t.datetime :created_at, precision: nil, null: false
      t.text :decryption_error
      t.text :event_id, null: false
      t.bigint :origin_server_ts, null: false
      t.boolean :redacted, default: false, null: false
      t.text :room_id, null: false
      t.text :sender, null: false
      t.text :type, null: false
      t.datetime :updated_at, precision: nil, null: false
      t.text :state_key
      t.text :relates_to_id
      t.text :rel_type
      t.text :session_id
      t.jsonb :raw
      t.jsonb :unsigned, default: {}, null: false
      t.jsonb :push_actions, default: [], null: false

      t.index :event_id, unique: true, name: :index_matrix_events_on_event_id
      t.index %i[room_id relates_to_id rel_type],
        name: :index_matrix_events_on_room_id_and_relates_to_id_and_rel_type
      t.index %i[room_id state_key], name: :index_matrix_events_on_room_id_and_state_key
      t.index %i[room_id origin_server_ts], name: :index_matrix_events_on_room_id_and_origin_server_ts
    end
  end
end
