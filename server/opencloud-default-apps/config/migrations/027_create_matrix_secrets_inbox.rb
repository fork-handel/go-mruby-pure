# frozen_string_literal: true

class CreateMatrixSecretsInbox < ActiveRecord::Migration[8.0]
  def change
    create_table :matrix_secrets_inbox do |t|
      t.text :secret_name, null: false
      t.text :secret, null: false

      t.index :secret_name, name: :index_matrix_secrets_inbox_on_secret_name
      t.datetime :created_at, precision: nil, null: false
      t.datetime :updated_at, precision: nil, null: false
    end
  end
end
