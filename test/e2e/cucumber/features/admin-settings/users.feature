@tablet
Feature: Users

  As an admin
  I want to create, edit, assign roles, control login, group and delete users
  So that the right people can sign in with the right rights

  Background:
    Given I'm logged in as "Admin"

  Scenario: I want to create a user
    Given no user named "e2e-user" exists
    And I'm on the "Users" admin screen
    When I create a user
    And enter "e2e-user" as the username
    And enter "E2E User" as the display name
    And enter "e2e-user@example.org" as the email
    And enter "Passw0rd!e2e" as the password
    And press the "Create" button
    Then "e2e-user" is listed
    And "e2e-user@example.org" is listed
    And "Allowed" is listed

  Scenario: I want to see the users
    Given the user "e2e-user" exists
    And I'm on the "Users" admin screen
    Then "admin" is listed
    And "e2e-user" is listed

  Scenario: I want to create a user whose username is taken
    Given the user "admin" exists
    And I'm on the "Users" admin screen
    When I try to create a user with username "admin"
    And display name "Another Admin"
    And email "another-admin@example.org"
    And password "Passw0rd!e2e"
    And press the "Create" button
    Then an error says the username "admin" already exists

  Scenario: I want to change a user's email
    Given the user "e2e-user" exists
    And I'm on the "Users" admin screen
    When I press the "e2e-user" button
    And I press the "Edit user" button
    And I enter "e2e-renamed@example.org" as the Email
    And save
    Then "e2e-renamed@example.org" is listed

  Scenario: I want to assign a role to a user
    Given the user "e2e-user" exists
    And the user "e2e-user" has the "User" role
    And I'm on the "Users" admin screen
    When I press the "e2e-user" button
    And I press the "Edit user" button
    And I press the "Role" button
    And I press the "Space Admin" button
    And save
    Then "Space Admin" is listed

  Scenario: I want to forbid a user from signing in
    Given the user "e2e-user" exists
    And I'm on the "Users" admin screen
    When I press the "e2e-user" button
    And I press the "Login" button
    Then the "Save" screen is shown
    When I press the "Login" button
    And I press the "Forbidden" button
    And save
    Then "Forbidden" is listed

  @desktop
  Scenario: I want to add a user to a group
    Given the user "e2e-user" exists
    And no group named "e2e-group" exists
    And the group "e2e-group" exists
    And I'm on the "Users" admin screen
    When I press the "e2e-user" button
    And I press the "Add to groups" button
    And I press the "Select group e2e-group" button
    And I press the "Add" button
    When I go to the "Groups" screen
    And I open "e2e-group"
    And I open "Members"
    Then "E2E User" is listed

  @desktop
  Scenario: I want to remove a user from a group
    Given the user "e2e-user" is a member of "e2e-group"
    And I'm on the "Users" admin screen
    When I press the "e2e-user" button
    And I press the "Remove from groups" button
    And I press the "Select group e2e-group" button
    And I press the "Remove" button
    When I go to the "Groups" screen
    And I open "e2e-group"
    And I open "Members"
    Then "E2E User" is not listed

  Scenario: I want to delete a user
    Given the user "e2e-user" exists
    And I'm on the "Users" admin screen
    When I press the "More actions e2e-user" menu options button
    And I press the "Delete" button
    And I press the "OK" button
    Then "e2e-user" is not listed
