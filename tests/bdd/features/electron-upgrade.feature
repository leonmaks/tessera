@electron-upgrade
Feature: Upgraded native runtime
  Scenario: The installed executable runs the requested Electron version
    Given the requested Electron upgrade is "45.3.2"
    When the installed Electron executable reports its runtime version
    Then its Electron runtime version matches the requested upgrade
