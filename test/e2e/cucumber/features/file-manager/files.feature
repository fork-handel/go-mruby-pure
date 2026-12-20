@tablet
Feature: Files

  As a user
  I want to browse the files and folders in my spaces
  So that I can find and open what I need

  Background:
    Given I'm logged in as "Admin"
    And I'm on the "Files" screen in my personal space

  Scenario: I want to see what is in my personal space
    Given the file "e2e-file.txt" exists in "/" in the "personal" space
    And the folder "e2e-folder" exists in "/" in the "personal" space
    Then "e2e-file.txt" is listed
    And "e2e-folder" is listed

  @desktop
  Scenario: I want to open a folder
    Given the folder "e2e-folder" exists in "/" in the "personal" space
    When I open "e2e-folder"
    Then the path bar contains "e2e-folder"
