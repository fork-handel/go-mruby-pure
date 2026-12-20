# frozen_string_literal: true

class CreateMatrixTimelineChunks < ActiveRecord::Migration[8.0]
  def change
    create_table :matrix_timeline_chunks do |t|
      t.text :room_id, null: false
      t.text :thread_root_id, default: "", null: false
      t.text :chunk_id, null: false
      t.text :previous_chunk_id
      t.text :next_chunk_id
      t.text :kind, null: false
      t.text :prev_token
      t.datetime :created_at, precision: nil, null: false
      t.datetime :updated_at, precision: nil, null: false

      t.check_constraint "kind IN ('event', 'gap')", name: :matrix_timeline_chunks_kind

      t.index %i[room_id thread_root_id chunk_id], unique: true,
        name: :index_matrix_timeline_chunks_on_room_thread_and_chunk_id
      t.index %i[room_id thread_root_id kind],
        name: :index_matrix_timeline_chunks_on_room_thread_and_kind
    end
  end
end
