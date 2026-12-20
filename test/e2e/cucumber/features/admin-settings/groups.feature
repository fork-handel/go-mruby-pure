@tablet
Feature: Groups

  As an admin
  I want to create, rename and delete groups and see their members
  So that I can give rights to many people at once

  Background:
    Given I'm logged in as "Admin"

  Scenario: I want to see the groups
    Given no group named "e2e-group" exists
    And the group "e2e-group" exists
    And I'm on the "Groups" admin screen
    Then "e2e-group" is listed

  Scenario: I want to create a group that already exists
    Given no group named "e2e-group" exists
    And the group "e2e-group" exists
    And I'm on the "Groups" admin screen
    When I create a group named "e2e-group"
    Then an error says the group "e2e-group" already exists

  Scenario: I want to rename a group
    Given no group named "e2e-group" exists
    And no group named "e2e-group-renamed" exists
    And the group "e2e-group" exists
    And I'm on the "Groups" admin screen
    And "e2e-group" is listed
    When I rename "e2e-group" to "e2e-group-renamed"
    Then "e2e-group-renamed" is listed
    And I wait for 2 seconds
    And "e2e-group" is not listed

  @desktop
  Scenario: I want to see a group's members
    Given no group named "e2e-group" exists
    And no user named "e2e-user" exists
    And the user "e2e-user" exists
    And the group "e2e-group" exists
    And the user "e2e-user" is a member of "e2e-group"
    And I'm on the "Groups" admin screen
    And "e2e-group" is listed
    When I open "e2e-group"
    And I open "Members"
    Then "e2e-user" is listed

  Scenario: I want to delete a group
    Given no group named "e2e-group" exists
    And the group "e2e-group" exists
    And I'm on the "Groups" admin screen
    And "e2e-group" is listed
    When I press the "More actions e2e-group" menu options button
    And I press the "Delete e2e-group" button
    And I press the "OK" button
    Then "e2e-group" is not listed
    And the server has no group named "e2e-group"
