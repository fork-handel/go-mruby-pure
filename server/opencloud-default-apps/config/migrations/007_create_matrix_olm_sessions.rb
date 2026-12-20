# frozen_string_literal: true

class CreateMatrixOlmSessions < ActiveRecord::Migration[8.0]
  def change
    create_table :matrix_olm_sessions do |t|
      t.datetime :created_at, precision: nil, null: false
      t.datetime :last_used_at, precision: nil
      t.text :pickle, null: false
      t.text :sender_key, null: false
      t.text :session_id, null: false
      t.datetime :updated_at, precision: nil, null: false
      t.boolean :created_using_fallback_key, default: false, null: false

      t.index :sender_key, name: :index_matrix_olm_sessions_on_sender_key
      t.index :session_id, unique: true, name: :index_matrix_olm_sessions_on_session_id
    end
  end
end
