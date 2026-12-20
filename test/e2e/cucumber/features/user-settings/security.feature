@tablet
Feature: Security

  As a user
  I want to change my password
  So that only I can sign in to my account

  Background:
    Given I'm logged in as "Admin"
    And I navigate to "/account"

  Scenario: I want to change my password with the wrong current password
    When I choose "Password"
    And enter "not-the-password" as the current password
    And enter "N3w-Passw0rd!e2e" as the new password twice
    And I press the "Change Password" button
    Then an error is shown
    When I cancel
    Then the password dialog closes
