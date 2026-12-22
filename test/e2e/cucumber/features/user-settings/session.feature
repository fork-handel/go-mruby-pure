@tablet
Feature: Session

  As a user
  I want to sign out
  So that nobody else can use my session on this device

  Background:
    Given I'm logged in as "Admin"

  Scenario: I want to sign out from the main menu
    When I open the main menu
    And choose "Log out"
    And I press the "Log Out" button
    Then the "Chooser" screen is shown
