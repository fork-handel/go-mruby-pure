@tablet
Feature: Action menu

  As a user
  I want to manage a file or folder from its action menu
  So that I can rename, copy, move, link and download it

  Background:
    Given I'm logged in as "Admin"
    And I'm on the "Files" screen in my personal space

  Scenario: I want to rename a file
    Given the file "e2e-renamed.txt" doesn't exist in "/" in the "personal" space
    And the file "e2e-file.txt" exists in "/" in the "personal" space
    When I press the "Show context menu for e2e-file.txt" menu options button
    And I press the "Rename" button
    And enter "e2e-renamed.txt" as the Name
    And I press the "Rename" button
    Then "e2e-renamed.txt" is listed
    And "e2e-file.txt" is not listed

  Scenario: I want to rename a folder
    Given the folder "e2e-renamed-folder" doesn't exist in "/" in the "personal" space
    And the folder "e2e-folder" exists in "/" in the "personal" space
    When I press the "Show context menu for e2e-folder" menu options button
    And I press the "Rename" button
    And enter "e2e-renamed-folder" as the Name
    And I press the "Rename" button
    Then "e2e-renamed-folder" is listed
    And "e2e-folder" is not listed

  @desktop
  Scenario: I want to copy a file to a folder
    Given the file "e2e-file.txt" exists in "/" in the "personal" space
    And the folder "e2e-folder" exists in "/" in the "personal" space
    And the file "e2e-file.txt" doesn't exist in "/e2e-folder" in the "personal" space
    When I press the "Show context menu for e2e-file.txt" menu options button
    And I press the "Copy to…" button
    And I choose "e2e-folder" as the destination
    And I press the "Copy here" button
    Then "e2e-file.txt" is listed in "/" in the "personal" space
    And "e2e-file.txt" is listed in "/e2e-folder" in the "personal" space

  @desktop
  Scenario: I want to replace a file when copying to a folder that already contains it
    Given the file "e2e-file.txt" exists in "/" in the "personal" space
    And the folder "e2e-folder" exists in "/" in the "personal" space
    When I press the "Show context menu for e2e-file.txt" menu options button
    And I press the "Copy to…" button
    And I choose "e2e-folder" as the destination
    And I press the "Copy here" button
    When I press the "Show context menu for e2e-file.txt" menu options button
    And I press the "Copy to…" button
    And I choose "e2e-folder" as the destination
    And I press the "Copy here" button
    And I press the "OK" button
    Then "e2e-file.txt" is listed in "/" in the "personal" space
    And "e2e-file.txt" is listed in "/e2e-folder" in the "personal" space

  @desktop
  Scenario: I want to move a file to a folder
    Given the file "e2e-file.txt" exists in "/" in the "personal" space
    And the folder "e2e-folder" exists in "/" in the "personal" space
    When I press the "Show context menu for e2e-file.txt" menu options button
    And I press the "Move to…" button
    And I choose "e2e-folder" as the destination
    And I press the "Move here" button
    Then "e2e-file.txt" is not listed in "/" in the "personal" space
    And "e2e-file.txt" is listed in "/e2e-folder" in the "personal" space

  @desktop
  Scenario: I want to copy a folder to another folder
    Given the folder "e2e-folder" exists in "/" in the "personal" space
    And the folder "e2e-target" exists in "/" in the "personal" space
    When I press the "Show context menu for e2e-folder" menu options button
    And I press the "Copy to…" button
    And I choose "e2e-target" as the destination
    And I press the "Copy here" button
    Then "e2e-folder" is listed in "/" in the "personal" space
    And "e2e-folder" is listed in "/e2e-target" in the "personal" space

  @desktop
  Scenario: I want to move a folder to another folder
    Given the folder "e2e-folder" exists in "/" in the "personal" space
    And the folder "e2e-target" exists in "/" in the "personal" space
    When I press the "Show context menu for e2e-folder" menu options button
    And I press the "Move to…" button
    And I choose "e2e-target" as the destination
    And I press the "Move here" button
    Then "e2e-folder" is not listed in "/" in the "personal" space
    And "e2e-folder" is listed in "/e2e-target" in the "personal" space

  Scenario: I want to copy a permanent link to a file
    Given the file "e2e-file.txt" exists in "/" in the "personal" space
    When I press the "Show context menu for e2e-file.txt" menu options button
    And I press the "Copy permanent link" button
    Then the "The link has been copied to your clipboard." toast is shown

  Scenario: I want to copy a permanent link to a folder
    Given the folder "e2e-folder" exists in "/" in the "personal" space
    When I press the "Show context menu for e2e-folder" menu options button
    And I press the "Copy permanent link" button
    Then the "The link has been copied to your clipboard." toast is shown

  @desktop
  Scenario: I want to open a shortcut
    Given the shortcut "e2e-shortcut.url" to "example.org" exists in "/" in the "personal" space
    When I open "e2e-shortcut.url"
    Then tab is open for "example.org"
    And close tab for "example.org"

  @skip
  Scenario: I want to download a file
    Given the file "e2e-file.txt" exists in "/" in the "personal" space
    When I press the "Show context menu for e2e-file.txt" menu options button
    And I press the "Download" button
    Then the file "e2e-file.txt" has downloaded

  @skip
  Scenario: I want to download a folder as an archive
    Given the folder "e2e-folder" exists in "/" in the "personal" space
    When I press the "Show context menu for e2e-folder" menu options button
    And I press the "Download" button
    Then the file "e2e-folder.zip" has downloaded

  @skip
  Scenario: I want to unlock a vault
    Given a locked vault root exists
    When I press the "Vault menu" button
    And I press the "Unlock vault" button
    And enter the passphrase
    And I press the "Unlock" button
    Then the vault is unlocked

  @skip
  Scenario: I want to lock a vault
    Given an unlocked vault root exists
    When I press the "Vault menu" button
    And I press the "Lock vault" button
    Then the vault is locked
