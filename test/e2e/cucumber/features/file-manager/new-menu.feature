@tablet
Feature: New menu

  As a user
  I want to create files, folders and shortcuts and upload files from the New menu
  So that I can add things to a folder

  Background:
    Given I'm logged in as "Admin"
    And I'm on the "Files" screen in my personal space

  Scenario: I want to create a text file
    Given the file "e2e-file.txt" doesn't exist in "/" in the "personal" space
    When I press the "New" menu button
    And choose "Note"
    And enter "e2e-file.txt" as the File name
    And press the "Create" button
    Then the "text editor" screen shows "e2e-file.txt"

  Scenario: I want to create a folder
    Given the folder "e2e-folder" doesn't exist in "/" in the "personal" space
    When I press the "New options" menu button
    And choose "Folder"
    And enter "e2e-folder" as the Folder name
    And press the "Create" button
    Then "e2e-folder" is listed

  Scenario: I want to create a shortcut
    When I press the "New options" menu button
    And choose "New shortcut"
    And enter "example.org" as the URL
    And enter "e2e-shortcut" as the name
    And press the "Create" button
    Then "e2e-shortcut.url" is listed

  Scenario: I want to upload a file
    Given the file "sample.txt" doesn't exist in "/" in the "personal" space
    When I press the "New options" menu button
    And choose the fixture "sample.txt"
    Then "sample.txt" is listed in "/" in the "personal" space

  @desktop
  Scenario: I want to upload a file into a folder
    Given the file "sample.txt" doesn't exist in "/" in the "personal" space
    Given the folder "e2e-folder" exists in "/" in the "personal" space
    When I open "e2e-folder"
    And the path bar contains "e2e-folder"
    When I press the "New options" menu button
    And choose the fixture "sample.txt"
    Then "sample.txt" is listed
    When I press the "Switch app" button
    And I press the "Files" button
    And I press the "Personal" button
    Then "sample.txt" is not listed
