# frozen_string_literal: true

class CreateMatrixThreadSummaries < ActiveRecord::Migration[8.0]
  def change
    create_table :matrix_thread_summaries do |t|
      t.text :room_id, null: false
      t.text :event_id, null: false
      t.jsonb :info, default: {}, null: false
      t.text :latest_reply_id
      t.integer :reply_count, default: 0, null: false
      t.datetime :created_at, precision: nil, null: false
      t.datetime :updated_at, precision: nil, null: false

      t.index %i[room_id event_id], unique: true,
        name: :index_matrix_thread_summaries_on_room_id_and_event_id
    end
  end
end
