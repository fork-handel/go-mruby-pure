@tablet
Feature: Your data

  As a user
  I want to export my personal data
  So that I can take my data with me

  Background:
    Given I'm logged in as "Admin"
    And I navigate to "/account"

  @skip
  Scenario: I want to export my personal data
    When I choose "Export personal data"
    Then the "Export requested" toast is shown
