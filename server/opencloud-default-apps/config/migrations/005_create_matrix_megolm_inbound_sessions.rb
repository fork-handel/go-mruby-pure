# frozen_string_literal: true

class CreateMatrixMegolmInboundSessions < ActiveRecord::Migration[8.0]
  def change
    create_table :matrix_megolm_inbound_sessions do |t|
      t.datetime :created_at, precision: nil, null: false
      t.text :pickle, null: false
      t.text :room_id, null: false
      t.text :sender_key, null: false
      t.text :session_id, null: false
      t.datetime :updated_at, precision: nil, null: false
      t.jsonb :signing_key, default: {}, null: false
      t.jsonb :sender_data, default: {}, null: false
      t.integer :sender_data_type
      t.boolean :backed_up, default: false, null: false
      t.boolean :imported, default: false, null: false
      t.jsonb :forwarder_data

      t.index :room_id, name: :index_matrix_megolm_inbound_sessions_on_room_id
      t.index :session_id, unique: true, name: :index_matrix_megolm_inbound_sessions_on_session_id
    end
  end
end
