@tablet
Feature: Trash

  As a user
  I want to restore or permanently delete items I moved to the trash
  So that I do not lose files by mistake and can reclaim space

  Background:
    Given I'm logged in as "Admin"
    And I'm on the "Files" screen in my personal space
    And the trash is empty

  Scenario: I want to delete a file
    Given the file "e2e-file.txt" exists in "/" in the "personal" space
    When I press the "Show context menu for e2e-file.txt" menu options button
    And I press the "Delete" button
    And I press the "Delete" button
    Then "e2e-file.txt" is not listed in "/" in the "personal" space
    When I navigate to "/files/trash/personal"
    Then "e2e-file.txt" is listed

  Scenario: I want to delete a folder
    Given the folder "e2e-folder" exists in "/" in the "personal" space
    When I press the "Show context menu for e2e-folder" menu options button
    And I press the "Delete" button
    And I press the "Delete" button
    Then "e2e-folder" is not listed in "/" in the "personal" space
    When I navigate to "/files/trash/personal"
    Then "e2e-folder" is listed

  Scenario: I want to restore a file from the trash
    Given the file "e2e-file.txt" is in the trash in the "personal" space
    And I navigate to "/files/trash/personal"
    When I restore "e2e-file.txt" from its row
    Then "e2e-file.txt" is not listed
    When I press the "Switch app" button
    And I press the "Files" button
    And I press the "Personal" button
    Then "e2e-file.txt" is listed

  Scenario: I want to restore a folder from the trash
    Given the folder "e2e-folder" is in the trash in the "personal" space
    And I navigate to "/files/trash/personal"
    When I restore "e2e-folder" from its row
    Then "e2e-folder" is not listed
    When I press the "Switch app" button
    And I press the "Files" button
    And I press the "Personal" button
    Then "e2e-folder" is listed

  Scenario: I want to restore a file from the trash action menu
    Given the file "e2e-file.txt" is in the trash in the "personal" space
    And I navigate to "/files/trash/personal"
    When I press the "Show context menu for e2e-file.txt" menu options button
    And I press the "Restore" button
    Then "e2e-file.txt" is not listed
    When I press the "Switch app" button
    And I press the "Files" button
    And I press the "Personal" button
    Then "e2e-file.txt" is listed

  Scenario: I want to restore a folder from the trash action menu
    Given the folder "e2e-folder" is in the trash in the "personal" space
    And I navigate to "/files/trash/personal"
    When I press the "Show context menu for e2e-folder" menu options button
    And I press the "Restore" button
    Then "e2e-folder" is not listed
    When I press the "Switch app" button
    And I press the "Files" button
    And I press the "Personal" button
    Then "e2e-folder" is listed

  Scenario: I want to permanently delete a file from the trash
    Given the file "e2e-file.txt" is in the trash in the "personal" space
    And I navigate to "/files/trash/personal"
    When I press the "Show context menu for e2e-file.txt" menu options button
    And I press the "Permanently delete" button
    And I press the "Permanently delete" button
    Then "e2e-file.txt" is not listed

  Scenario: I want to permanently delete a folder from the trash
    Given the folder "e2e-folder" is in the trash in the "personal" space
    And I navigate to "/files/trash/personal"
    When I press the "Show context menu for e2e-folder" menu options button
    And I press the "Permanently delete" button
    And I press the "Permanently delete" button
    Then "e2e-folder" is not listed

  Scenario: I want to empty the trash
    Given the file "e2e-file.txt" is in the trash in the "personal" space
    And I navigate to "/files/trash/personal"
    When I choose "Empty trash bin"
    And I press the "Empty trash bin" button
    Then the trash is empty
