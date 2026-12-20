@verify-runner
Feature: Self contained verification environment
  Scenario: Git shell installed on another drive
    Given a verification caller without shell or worker configuration
    When verification uses a Git installation on another drive
    Then all five verification stages use the prepared child environment
  Scenario: Failed stage remains a failure
    Given a verification caller without shell or worker configuration
    When the second verification stage fails
    Then verification returns that failure and starts no later stage
  Scenario: No usable POSIX shell
    Given a verification caller without shell or worker configuration
    When no usable verification shell exists
    Then verification reports the missing shell before starting any stage
