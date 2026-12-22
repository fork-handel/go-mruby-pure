@tablet
Feature: Shares

  As a user
  I want to see the items I shared and manage the shares I received
  So that I can collaborate on them with other people

  Background:
    Given I'm logged in as "Admin"
    And I'm on the "Files" screen in my personal space

  @skip
  Scenario: I want a file shared by link in Shares
    Given the file "e2e-file.txt" exists in "/" in the "personal" space
    When I press the "Show context menu for e2e-file.txt" menu options button
    And I press the "Share" button
    And I add a link
    And I press the "Copy link" button
    Then the link is listed
    When I go to the "Shared via link" screen
    Then "e2e-file.txt" is listed

  @skip
  Scenario: I want a folder shared by link in Shares
    Given the folder "e2e-folder" exists in "/" in the "personal" space
    When I press the "Show context menu for e2e-folder" menu options button
    And I press the "Share" button
    And I add a link
    And I press the "Copy link" button
    Then the link is listed
    When I go to the "Shared via link" screen
    Then "e2e-folder" is listed

  @skip
  Scenario: I want to enable sync for a received file share
    Given the file "e2e-file.txt" is shared with me
    When I press the "Show context menu for e2e-file.txt" menu options button
    And I press the "Enable sync" button
    Then "e2e-file.txt" is listed in "/" in the "personal" space

  @skip
  Scenario: I want to disable sync for a received file share
    Given the file "e2e-file.txt" is shared with me and synced
    When I press the "Show context menu for e2e-file.txt" menu options button
    And I press the "Disable sync" button
    Then "e2e-file.txt" is not listed in "/" in the "personal" space

  @skip
  Scenario: I want to hide a received file share
    Given the file "e2e-file.txt" is shared with me
    When I press the "Show context menu for e2e-file.txt" menu options button
    And I press the "Hide share" button
    Then "e2e-file.txt" is not listed

  @skip
  Scenario: I want to enable sync for a received folder share
    Given the folder "e2e-folder" is shared with me
    When I press the "Show context menu for e2e-folder" menu options button
    And I press the "Enable sync" button
    Then "e2e-folder" is listed in "/" in the "personal" space

  @skip
  Scenario: I want to disable sync for a received folder share
    Given the folder "e2e-folder" is shared with me and synced
    When I press the "Show context menu for e2e-folder" menu options button
    And I press the "Disable sync" button
    Then "e2e-folder" is not listed in "/" in the "personal" space

  @skip
  Scenario: I want to hide a received folder share
    Given the folder "e2e-folder" is shared with me
    When I press the "Show context menu for e2e-folder" menu options button
    And I press the "Hide share" button
    Then "e2e-folder" is not listed
