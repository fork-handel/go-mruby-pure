@tablet
Feature: Profile

  As a user
  I want to see who I am signed in as
  So that I know which account I am using

  Background:
    Given I'm logged in as "Admin"
    And I navigate to "/account"

  Scenario: I want to see my username
    Then "admin" is listed
