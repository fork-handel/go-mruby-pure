# frozen_string_literal: true

class CreateMatrixCredentials < ActiveRecord::Migration[8.0]
  def change
    create_table :matrix_credentials do |t|
      t.text :access_token
      t.datetime :created_at, precision: nil, null: false
      t.text :device_id, null: false
      t.text :client_id
      t.bigint :expires_at
      t.text :homeserver_url, null: false
      t.text :matrix_user_id
      t.text :refresh_token
      t.datetime :updated_at, precision: nil, null: false
    end
  end
end
