@automatic-save-conflict
Feature: Rejected table drafts remain recoverable without an automatic overwrite
 Scenario: CEM06 Autosave queued behind a stale explicit save
  Given ASC: an explicit table save is held and its autosave callback is queued
  When ASC: a foreign writer commits before the held request is rejected
  Then ASC: foreign authority and the local recovery draft remain until explicit Retry
