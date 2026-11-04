Feature: Movable meeting range and duration-assisted capture
 Scenario: MR01 to MR07 preserve clocks days drafts and canonical content
  Given a journal meeting with typed optional metadata and children
  When its time window is moved and compact range choices are edited
  Then duration provenance overnight persistence and unchanged graph boundaries pass in the real browser
