# frozen_string_literal: true

class CreateMatrixUserIdentities < ActiveRecord::Migration[8.0]
  def change
    create_table :matrix_user_identities do |t|
      t.text :matrix_user_id, null: false
      t.boolean :own, default: false, null: false
      t.jsonb :master_key
      t.jsonb :self_signing_key
      t.jsonb :user_signing_key
      t.boolean :verified, default: false, null: false

      t.index :matrix_user_id, unique: true, name: :index_matrix_user_identities_on_matrix_user_id
      t.datetime :created_at, precision: nil, null: false
      t.datetime :updated_at, precision: nil, null: false
    end
  end
end
