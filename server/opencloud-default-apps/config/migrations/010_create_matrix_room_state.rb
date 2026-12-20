# frozen_string_literal: true

class CreateMatrixRoomState < ActiveRecord::Migration[8.0]
  def change
    create_table :matrix_room_state do |t|
      t.text :room_id, null: false
      t.text :event_type, null: false
      t.text :state_key, default: "", null: false
      t.boolean :stripped, default: false, null: false
      t.text :event_id
      t.text :sender
      t.bigint :origin_server_ts
      t.jsonb :content, default: {}, null: false
      t.jsonb :prev_content

      t.index %i[room_id event_type state_key], unique: true,
        name: :index_matrix_room_state_on_room_id_and_event_type_and_state_key
      t.index :room_id, name: :index_matrix_room_state_on_room_id
      t.datetime :created_at, precision: nil, null: false
      t.datetime :updated_at, precision: nil, null: false
    end
  end
end
