@tablet
Feature: Fonts

  As an admin
  I want to see and manage the fonts office documents use
  So that documents render in the fonts I choose

  Background:
    Given I'm logged in as "Admin"

  Scenario: I want to see uploaded fonts
    Given the font "Groutpix F Torch" is uploaded to the server
    And I'm on the "Fonts" admin screen
    Then "Groutpix F Torch" is listed

  Scenario: I want to upload a font
    Given no fonts are uploaded to the server
    And I'm on the "Fonts" admin screen
    When I upload the font "Groutpix F Torch"
    Then "Groutpix F Torch" is listed

  Scenario: I want to delete a font
    Given the font "Groutpix F Torch" is uploaded to the server
    And I'm on the "Fonts" admin screen
    And "Groutpix F Torch" is listed
    When I press the "Delete Groutpix F Torch" button
    Then "Groutpix F Torch" is not listed
    And the server has no uploaded fonts
