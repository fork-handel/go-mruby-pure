# frozen_string_literal: true

class CreateMatrixTimelineEntries < ActiveRecord::Migration[8.0]
  def change
    create_table :matrix_timeline_entries do |t|
      t.text :room_id, null: false
      t.text :thread_root_id, default: "", null: false
      t.text :chunk_id, null: false
      t.text :event_id, null: false
      t.integer :position, null: false
      t.datetime :created_at, precision: nil, null: false
      t.datetime :updated_at, precision: nil, null: false

      t.index %i[room_id thread_root_id chunk_id position],
        unique: true,
        name: :index_matrix_timeline_entries_on_room_thread_chunk_and_position
      t.index %i[room_id thread_root_id event_id],
        unique: true,
        name: :index_matrix_timeline_entries_on_room_thread_and_event_id
    end
  end
end
