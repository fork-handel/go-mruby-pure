# frozen_string_literal: true

class CreateMatrixOlmHashes < ActiveRecord::Migration[8.0]
  def change
    create_table :matrix_olm_hashes do |t|
      t.text :sender_key, null: false
      t.text :message_hash, null: false
      t.datetime :created_at, precision: nil, null: false
      t.datetime :updated_at, precision: nil, null: false

      t.index %i[sender_key message_hash], unique: true,
        name: :index_matrix_olm_hashes_on_sender_key_and_message_hash
    end
  end
end
