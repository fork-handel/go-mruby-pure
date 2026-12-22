@tablet
Feature: Spaces

  As a user
  I want to turn a file or folder into a project space and see it in Spaces
  So that a team can work on it together

  Background:
    Given I'm logged in as "Admin"
    And I'm on the "Files" screen in my personal space

  Scenario: I want to create a project space from a file
    Given no project space named "e2e-space" exists
    Given the file "e2e-file.txt" exists in "/" in the "personal" space
    When I press the "Show context menu for e2e-file.txt" menu options button
    And I press the "Create Space from selection" button
    And I enter "e2e-space" as the Space name
    And I press the "Create" button
    Then the "Space was created successfully" toast is shown
    When I go to the "Spaces" screen
    Then "e2e-space" is listed

  Scenario: I want to create a project space from a folder
    Given no project space named "e2e-folder" exists
    Given the folder "e2e-folder" exists in "/" in the "personal" space
    When I press the "Show context menu for e2e-folder" menu options button
    And I press the "Create Space from selection" button
    And I enter "e2e-folder" as the Space name
    And I press the "Create" button
    Then the "Space was created successfully" toast is shown
    When I go to the "Spaces" screen
    Then "e2e-folder" is listed
