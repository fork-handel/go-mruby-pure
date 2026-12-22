@tablet
Feature: Side panel

  As a user
  I want a file's or folder's details, shares, links, tags and activity in the side panel
  So that I can see and change them without leaving the list

  Background:
    Given I'm logged in as "Admin"
    And I'm on the "Files" screen in my personal space

  Scenario: I want to see a file's details
    Given the file "e2e-file.txt" exists in "/" in the "personal" space
    When I press the "Show context menu for e2e-file.txt" menu options button
    And I press the "Details" button
    Then the side panel shows "Details"

  Scenario: I want to see a folder's details
    Given the folder "e2e-folder" exists in "/" in the "personal" space
    When I press the "Show context menu for e2e-folder" menu options button
    And I press the "Details" button
    Then the side panel shows "Details"

  @skip
  Scenario: I want to see a file's shares
    Given the file "e2e-file.txt" exists in "/" in the "personal" space
    When I press the "Show context menu for e2e-file.txt" menu options button
    And I press the "Share" button
    Then the side panel shows "Shares"

  @skip
  Scenario: I want to see a folder's shares
    Given the folder "e2e-folder" exists in "/" in the "personal" space
    When I press the "Show context menu for e2e-folder" menu options button
    And I press the "Share" button
    Then the side panel shows "Shares"

  @skip
  Scenario: I want to create a link for a file
    Given the file "e2e-file.txt" exists in "/" in the "personal" space
    When I press the "Show context menu for e2e-file.txt" menu options button
    And I press the "Share" button
    And I add a link
    And I press the "Copy link" button
    Then the link is listed

  @skip
  Scenario: I want to create a link for a folder
    Given the folder "e2e-folder" exists in "/" in the "personal" space
    When I press the "Show context menu for e2e-folder" menu options button
    And I press the "Share" button
    And I add a link
    And I press the "Copy link" button
    Then the link is listed

  Scenario: I want to tag a file
    Given the file "e2e-file.txt" exists in "/" in the "personal" space
    When I press the "Show context menu for e2e-file.txt" menu options button
    And I press the "Details" button
    And I add the tag "e2e-tag"
    Then the tag "e2e-tag" is listed

  Scenario: I want to tag a folder
    Given the folder "e2e-folder" exists in "/" in the "personal" space
    When I press the "Show context menu for e2e-folder" menu options button
    And I press the "Details" button
    And I add the tag "e2e-tag"
    Then the tag "e2e-tag" is listed

  Scenario: I want to see a file's activity
    Given the file "e2e-file.txt" exists in "/" in the "personal" space
    When I press the "Show context menu for e2e-file.txt" menu options button
    And I press the "Details" button
    And I open "Activities"
    Then the "Activities" screen is shown

  Scenario: I want to see a folder's activity
    Given the folder "e2e-folder" exists in "/" in the "personal" space
    When I press the "Show context menu for e2e-folder" menu options button
    And I press the "Details" button
    And I open "Activities"
    Then the "Activities" screen is shown
