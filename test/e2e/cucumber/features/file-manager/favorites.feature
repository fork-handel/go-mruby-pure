@tablet
Feature: Favorites

  As a user
  I want to keep the files and folders I use often in Favorites
  So that I can reach them quickly

  Background:
    Given I'm logged in as "Admin"
    And I'm on the "Files" screen in my personal space

  Scenario: I want to favorite a file
    Given the file "e2e-file.txt" exists in "/" in the "personal" space
    When I press the "Show context menu for e2e-file.txt" menu options button
    And I press the "Toggle favorite" button
    And I go to the "Favorites" screen
    Then "e2e-file.txt" is listed

  Scenario: I want to favorite a folder
    Given the folder "e2e-folder" exists in "/" in the "personal" space
    When I press the "Show context menu for e2e-folder" menu options button
    And I press the "Toggle favorite" button
    And I go to the "Favorites" screen
    Then "e2e-folder" is listed
