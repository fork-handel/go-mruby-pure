@tablet
Feature: Previews

  As a user
  I want to open a file in its app, or download it when no app can show it
  So that I can read every file I have

  Background:
    Given I'm logged in as "Admin"
    And I'm on the "Files" screen in my personal space

  @desktop
  Scenario: I want to open an image in Preview
    Given the image "image.png" exists in "/" in the "personal" space
    When I open "image.png"
    Then the "Preview" screen shows "image.png"

  @desktop
  Scenario: I want to open a text file in its app
    Given the file "e2e-file.txt" exists in "/" in the "personal" space
    When I open "e2e-file.txt"
    Then the "Text Editor" app opens "e2e-file.txt"

  @desktop
  Scenario: I want to download a file when no app can show it
    Given the file "e2e-file.bin" exists in "/" in the "personal" space
    When I open "e2e-file.bin"
    Then a dialog asks whether to download "e2e-file.bin"
    When I cancel
    Then the dialog closes
