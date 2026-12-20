# frozen_string_literal: true

class CreateMatrixThreadSubscriptions < ActiveRecord::Migration[8.0]
  def change
    create_table :matrix_thread_subscriptions do |t|
      t.text :room_id, null: false
      t.text :event_id, null: false
      t.text :status, null: false
      t.bigint :bump_stamp
      t.datetime :created_at, precision: nil, null: false
      t.datetime :updated_at, precision: nil, null: false

      t.index %i[room_id event_id], unique: true,
        name: :index_matrix_thread_subscriptions_on_room_id_and_event_id
    end
  end
end
