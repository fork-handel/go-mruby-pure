@tablet
Feature: Spaces

  As an admin
  I want to see, rename, disable and delete project spaces
  So that I can keep the server's spaces in order

  Background:
    Given I'm logged in as "Admin"

  Scenario: I want to see a project space
    Given no project space named "e2e-space" exists
    And the project space "e2e-space" exists
    And I'm on the "Spaces" admin screen
    Then "e2e-space" is listed

  Scenario: I want to rename a project space
    Given no project space named "e2e-space" exists
    And no project space named "e2e-space-renamed" exists
    And the project space "e2e-space" exists
    And I'm on the "Spaces" admin screen
    And "e2e-space" is listed
    When I press the "Show context menu for e2e-space" menu options button
    And I press the "Rename" button
    And I enter "e2e-space-renamed" as the Space name
    And I press the "Rename" button
    Then the "Space name was changed successfully" toast is shown
    And "e2e-space-renamed" is listed
    And "e2e-space" is not listed

  Scenario: I want to disable and delete a project space
    Given no project space named "e2e-space" exists
    And the project space "e2e-space" exists
    And I'm on the "Spaces" admin screen
    And "e2e-space" is listed
    When I press the "Show context menu for e2e-space" menu options button
    And I press the "Disable" button
    And I press the "Disable" button
    And I press the "Show context menu for e2e-space" menu options button
    And I press the "Delete" button
    And I press the "Delete" button
    Then "e2e-space" is not listed
