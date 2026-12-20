@tablet
Feature: Search

  As a user
  I want to find a file or folder by its name
  So that I do not have to browse for it

  Background:
    Given I'm logged in as "Admin"
    And I'm on the "Files" screen in my personal space

  Scenario: I want to search for a file
    Given the file "e2e-file.txt" exists in "/" in the "personal" space
    When I open search
    And search for "e2e-file.txt"
    Then the search results list "e2e-file.txt"

  Scenario: I want to search for a folder
    Given the folder "e2e-folder" exists in "/" in the "personal" space
    When I open search
    And search for "e2e-folder"
    Then the search results list "e2e-folder"
