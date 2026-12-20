@tablet
Feature: Appearance

  As a user
  I want to choose the theme the app uses
  So that it is comfortable to read

  Background:
    Given I'm logged in as "Admin"
    And I navigate to "/account"

  Scenario: I want to change the theme
    When I press the "Theme" button
    And I choose "Dark" as the theme
    And I press the "Theme" button
    Then the theme is "Dark"
    When I reload the page
    And I press the "Theme" button
    Then the theme is still "Dark"
    And I choose "System" as the theme
    And I press the "Theme" button
    Then the theme is "System"
