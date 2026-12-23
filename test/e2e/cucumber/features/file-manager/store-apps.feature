@desktop
Feature: Store apps

  As a user
  I want to open a file in an app the server runs over WOPI
  So that I can edit it there, while the server keeps the file locked for me

  Background:
    Given I'm logged in as "Admin"
    And I'm on the "Files" screen in my personal space

  Scenario: I want to open a text file in StoreText
    Given the file "e2e-store.txt" exists in "/" in the "personal" space
    And the file "e2e-store.txt" contains "hello store"
    When I open "e2e-store.txt"
    Then the "StoreText" app opens "e2e-store.txt"
    And the "StoreText" screen shows "hello store"

  Scenario: I want the file locked while I edit it
    Given the file "e2e-store.txt" exists in "/" in the "personal" space
    When I open "e2e-store.txt"
    Then the "StoreText" app opens "e2e-store.txt"
    And the file "e2e-store.txt" is locked on the server
    When I press the "Close" button
    Then the file "e2e-store.txt" is not locked on the server

  Scenario: I want to save what I wrote
    Given the file "e2e-store.txt" exists in "/" in the "personal" space
    And the file "e2e-store.txt" contains "hello store"
    When I open "e2e-store.txt"
    Then the "StoreText" app opens "e2e-store.txt"
    When I enter "written in StoreText" as the Content
    And I press the "Save" button
    Then the file "e2e-store.txt" on the server contains "written in StoreText"

  Scenario: I want what I wrote saved when I close the app
    Given the file "e2e-store.txt" exists in "/" in the "personal" space
    And the file "e2e-store.txt" contains "hello store"
    When I open "e2e-store.txt"
    Then the "StoreText" app opens "e2e-store.txt"
    When I enter "written before closing" as the Content
    And I press the "Close" button
    Then the file "e2e-store.txt" on the server contains "written before closing"
    And the file "e2e-store.txt" is not locked on the server
