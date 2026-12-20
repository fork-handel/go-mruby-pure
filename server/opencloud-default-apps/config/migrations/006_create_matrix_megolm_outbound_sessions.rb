# frozen_string_literal: true

class CreateMatrixMegolmOutboundSessions < ActiveRecord::Migration[8.0]
  def change
    create_table :matrix_megolm_outbound_sessions do |t|
      t.datetime :created_at, precision: nil, null: false
      t.integer :message_count, default: 0, null: false
      t.text :pickle, null: false
      t.text :room_id, null: false
      t.text :session_id, null: false
      t.jsonb :shared_with, default: {}, null: false
      t.datetime :started_at, precision: nil, null: false

      t.index :room_id, unique: true, name: :index_matrix_megolm_outbound_sessions_on_room_id
      t.datetime :updated_at, precision: nil, null: false
    end
  end
end
